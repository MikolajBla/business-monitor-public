

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."get_all_products_with_stock"() RETURNS TABLE("id" bigint, "name" "text", "theme" "text", "is_for_sale" boolean, "is_customizable" boolean, "sold" bigint, "remaining" bigint, "img" "text", "category" "text")
    LANGUAGE "sql" STABLE
    AS $$SELECT
    p.id,
    p.name,
    p.theme,
    p.is_for_sale,
    p.is_customizable,
    COALESCE(sales.total_sold, 0)::bigint AS sold,
    (COALESCE(purchases.total_purchased, 0) - COALESCE(sales.total_sold, 0))::bigint AS remaining,
    p.img,
    p.category
FROM
    products p
    LEFT JOIN (
      SELECT
        product_id,
        SUM(quantity) AS total_purchased
      FROM
        purchase_items
      GROUP BY
        product_id
    ) purchases ON purchases.product_id = p.id
    LEFT JOIN (
      SELECT
        oi.product_id,
        SUM(oi.quantity) AS total_sold
      FROM
        order_item oi
        JOIN orders o ON oi.order_id = o.id
      WHERE
        o.status_id != 5 -- Pomijamy zamówienia anulowane
      GROUP BY
        oi.product_id
    ) sales ON sales.product_id = p.id
ORDER BY
    p.id ASC;$$;


ALTER FUNCTION "public"."get_all_products_with_stock"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_bestsellers"() RETURNS TABLE("id" bigint, "name" "text", "img" "text", "total_sold" bigint)
    LANGUAGE "sql"
    AS $$SELECT
    p.id,
    p.name,
    p.img,
    COALESCE(SUM(oi.quantity), 0)::bigint AS total_sold
  FROM
    order_item oi
  JOIN
    products p ON oi.product_id = p.id
  -- POPRAWKA: Dodajemy JOIN do tabeli 'orders', aby sprawdzić status
  JOIN 
    orders o ON oi.order_id = o.id
  WHERE
    o.status_id != 5 -- Ignorujemy anulowane
  GROUP BY
    p.id, p.name, p.img
  ORDER BY
    total_sold DESC
  LIMIT 6;$$;


ALTER FUNCTION "public"."get_bestsellers"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_dashboard_kpis"() RETURNS TABLE("total_revenue" double precision, "total_orders" bigint, "average_order_value" double precision)
    LANGUAGE "sql"
    AS $$
  SELECT
    COALESCE(SUM(value), 0)::float8 AS total_revenue,
    COALESCE(COUNT(id), 0) AS total_orders,
    COALESCE(AVG(value), 0)::float8 AS average_order_value
  FROM
    orders
  WHERE
    date >= (NOW() - INTERVAL '30 days')
    AND status_id != 5; 
$$;


ALTER FUNCTION "public"."get_dashboard_kpis"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_dashboard_kpis_with_trend"() RETURNS TABLE("total_revenue" double precision, "previous_total_revenue" double precision, "total_orders" bigint, "average_order_value" double precision)
    LANGUAGE "sql"
    AS $$SELECT
  -- 1. Przychód z ostatnich 30 dni (NETTO: Wartość - Opłaty)
  COALESCE(
    SUM(value - (COALESCE(platform_fees, 0) + COALESCE(shipping_cost, 0))) 
    FILTER (WHERE date >= (NOW() - INTERVAL '30 days')), 
    0
  )::float8 AS total_revenue,
  
  -- 2. Przychód z poprzednich 30 dni (NETTO)
  COALESCE(
    SUM(value - (COALESCE(platform_fees, 0) + COALESCE(shipping_cost, 0))) 
    FILTER (WHERE date >= (NOW() - INTERVAL '60 days') AND date < (NOW() - INTERVAL '30 days')), 
    0
  )::float8 AS previous_total_revenue,
  
  -- 3. Ilość zamówień (Bez zmian - liczymy sztuki)
  COALESCE(
    COUNT(id) 
    FILTER (WHERE date >= (NOW() - INTERVAL '30 days')), 
    0
  ) AS total_orders,

  -- 4. Średnia wartość zamówienia (NETTO)
  COALESCE(
    AVG(value - (COALESCE(platform_fees, 0) + COALESCE(shipping_cost, 0))) 
    FILTER (WHERE date >= (NOW() - INTERVAL '30 days')), 
    0
  )::float8 AS average_order_value

FROM
  orders
WHERE
  status_id != 5 -- Ignorujemy anulowane
  AND date >= (NOW() - INTERVAL '60 days'); -- Pobieramy dane z 60 dni$$;


ALTER FUNCTION "public"."get_dashboard_kpis_with_trend"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_financial_stats"("p_months_back" integer DEFAULT 14, "p_ignored_categories" "text"[] DEFAULT '{}'::"text"[]) RETURNS TABLE("month_label" "text", "income" double precision, "cost" double precision, "profit" double precision)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    RETURN QUERY
    WITH all_months AS (
        -- 1. Generowanie osi czasu na podstawie argumentu p_months_back
        SELECT date_trunc('month', generated_date) AS month
        FROM generate_series(
            date_trunc('month', NOW()) - (p_months_back || ' month')::interval,
            date_trunc('month', NOW()),
            '1 month'::interval
        ) generated_date
    ),
    monthly_net_income AS (
        -- 2. Przychód Netto (bez zmian)
        SELECT
            date_trunc('month', o.date) AS month,
            SUM(o.value - (COALESCE(o.platform_fees, 0) + COALESCE(o.shipping_cost, 0))) AS net_income
        FROM orders o
        WHERE o.status_id != 5
        GROUP BY 1
    ),
    monthly_purchase_cost AS (
        -- 3. Koszty z filtrowaniem kategorii
        SELECT
            date_trunc('month', po.purchase_date) AS month,
            SUM(pi.quantity * pi.price_per_unit) AS cost
        FROM purchase_items pi
        JOIN purchase_orders po ON pi.purchase_id = po.id
        JOIN products pr ON pi.product_id = pr.id
        WHERE 
            -- Logika ignorowania kategorii przekazanych w tablicy
            NOT (pr.category = ANY(p_ignored_categories))
            OR pr.category IS NULL
        GROUP BY 1
    )
    -- 4. Finalne połączenie danych
    SELECT
        TO_CHAR(m.month, 'YYYY-MM')::text AS month_label,
        COALESCE(i.net_income, 0)::float8 AS income,
        COALESCE(p.cost, 0)::float8 AS cost,
        (COALESCE(i.net_income, 0) - COALESCE(p.cost, 0))::float8 AS profit
    FROM all_months m
    LEFT JOIN monthly_net_income i ON m.month = i.month
    LEFT JOIN monthly_purchase_cost p ON m.month = p.month
    WHERE m.month <= date_trunc('month', NOW())
    ORDER BY m.month ASC;
END;
$$;


ALTER FUNCTION "public"."get_financial_stats"("p_months_back" integer, "p_ignored_categories" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_monthly_revenue"() RETURNS TABLE("month_name" "text", "revenue" double precision)
    LANGUAGE "sql"
    AS $$SELECT
    TO_CHAR(DATE_TRUNC('month', date), 'Mon') AS month_name,
    COALESCE(SUM(value), 0)::float8 AS revenue
  FROM
    orders
  WHERE
    date >= (NOW() - INTERVAL '6 months')
    AND status_id != 5 
  GROUP BY
    DATE_TRUNC('month', date)
  ORDER BY
    DATE_TRUNC('month', date) ASC;$$;


ALTER FUNCTION "public"."get_monthly_revenue"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_monthly_revenue_v2"() RETURNS TABLE("month_label" "text", "income" double precision, "cost" double precision, "profit" double precision)
    LANGUAGE "sql"
    AS $$-- 1. Stwórz oś czasu (ostatnie 14 miesięcy)
WITH all_months AS (
    SELECT date_trunc('month', generated_date) AS month
    FROM generate_series(
        NOW() - INTERVAL '14 months',
        NOW(),
        '1 month'::interval
    ) generated_date
),

monthly_net_income AS (
    SELECT
        date_trunc('month', date) AS month,
        SUM(
            value 
            - (COALESCE(platform_fees, 0) + COALESCE(shipping_cost, 0))
        ) AS net_income
    FROM orders
    WHERE status_id != 5 -- Ignorujemy anulowane
    GROUP BY 1
),

monthly_purchase_cost AS (
    SELECT
        date_trunc('month', po.purchase_date) AS month,
        SUM(pi.quantity * pi.price_per_unit) AS cost
    FROM purchase_items pi
    JOIN purchase_orders po ON pi.purchase_id = po.id
    -- Jeśli chcesz widzieć TYLKO wydatki zewnętrzne (bez produkcji), 
    -- odkomentuj poniższą linię:
    -- WHERE po.platform = 'Zakup zewnętrzny'
    GROUP BY 1
)

SELECT
    TO_CHAR(m.month, 'YYYY-MM') AS month_label,
    COALESCE(i.net_income, 0)::float8 AS income,
    COALESCE(p.cost, 0)::float8 AS cost,
    (COALESCE(i.net_income, 0) - COALESCE(p.cost, 0))::float8 AS profit
FROM all_months m
LEFT JOIN monthly_net_income i ON m.month = i.month
LEFT JOIN monthly_purchase_cost p ON m.month = p.month
WHERE m.month <= date_trunc('month', NOW())
ORDER BY m.month ASC
LIMIT 16;$$;


ALTER FUNCTION "public"."get_monthly_revenue_v2"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orders_with_items"() RETURNS TABLE("order_id" bigint, "platform" "text", "country" "text", "city" "text", "value" double precision, "date" "date", "created_at" timestamp with time zone, "shipping_label" "text", "shipping_company" bigint, "shipping_cost" numeric, "shipping_income" numeric, "platform_fees" numeric, "shipping_company_obj" "jsonb", "status" "text", "items" "jsonb")
    LANGUAGE "sql"
    AS $$
  SELECT
    o.id AS order_id,
    o.platform,
    o.country,
    o.city,
    o.value,
    o.date,
    o.created_at,
    o.shipping_label,
    o.shipping_company,
    o.shipping_cost,
    o.shipping_income,
    o.platform_fees,
    to_jsonb(sc) AS shipping_company_obj,
    ss.name AS status,
    COALESCE(
      jsonb_agg(
        DISTINCT jsonb_build_object(
          'product_id', p.id,
          'name', p.name,
          'price', oi.price,
          'quantity', oi.quantity,
          'img', p.img,
          'theme', p.theme,
          'customization_text', oi.customization_text,
          'customization_file', oi.customization_file
        )
      ) FILTER (WHERE p.id IS NOT NULL),
      '[]'::jsonb
    ) AS items
  FROM public.orders o
  LEFT JOIN public.order_item oi ON oi.order_id = o.id
  LEFT JOIN public.products p ON p.id = oi.product_id
  LEFT JOIN public.status_states ss ON ss.id = o.status_id
  LEFT JOIN public.shipping_companies sc ON sc.id = o.shipping_company
  GROUP BY
    o.id, o.platform, o.country, o.city, o.value, o.date, o.created_at,
    o.shipping_label, ss.name, o.shipping_company, o.shipping_cost, o.shipping_income, o.platform_fees, sc.id
  ORDER BY o.date DESC, o.created_at DESC;
$$;


ALTER FUNCTION "public"."get_orders_with_items"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_total_lifetime_profit"() RETURNS numeric
    LANGUAGE "sql"
    AS $$SELECT
    (
      -- 1. Bilans z zamówień: (Wartość zamówień) - (Prowizje) - (Koszt Etykiet)
      COALESCE((
        SELECT COALESCE(SUM(value::numeric), 0)
          - COALESCE(SUM(platform_fees), 0)
          - COALESCE(SUM(shipping_cost), 0)
        FROM public.orders
        WHERE status_id != 5 -- Ignorujemy anulowane
      ), 0)
    )
    -
    (
      -- 2. NOWA LOGIKA: Sumujemy realne koszty z nagłówków faktur
      COALESCE((
        SELECT COALESCE(SUM(total_value::numeric), 0)
        FROM public.purchase_orders
      ), 0)
    )
  AS total_profit;$$;


ALTER FUNCTION "public"."get_total_lifetime_profit"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."shipping_companies" (
    "id" bigint NOT NULL,
    "name" "text",
    "img" "text",
    "sendingLabel" boolean,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."shipping_companies" OWNER TO "postgres";


ALTER TABLE "public"."shipping_companies" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."Courier_companies_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."order_item" (
    "id" bigint NOT NULL,
    "product_id" bigint NOT NULL,
    "price" double precision,
    "quantity" bigint,
    "order_id" bigint,
    "customization_text" "text",
    "customization_file" "text"
);


ALTER TABLE "public"."order_item" OWNER TO "postgres";


COMMENT ON TABLE "public"."order_item" IS 'tabela zawierająca wszystkie sprzedaże';



CREATE TABLE IF NOT EXISTS "public"."orders" (
    "id" bigint NOT NULL,
    "platform" "text",
    "country" "text",
    "city" "text",
    "value" double precision,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "status_id" bigint,
    "date" "date",
    "shipping_label" "text",
    "shipping_company" bigint,
    "platform_fees" numeric DEFAULT 0,
    "shipping_cost" numeric DEFAULT 0,
    "shipping_income" numeric DEFAULT 0
);


ALTER TABLE "public"."orders" OWNER TO "postgres";


COMMENT ON TABLE "public"."orders" IS 'Tabela z zamówieniami';



COMMENT ON COLUMN "public"."orders"."date" IS 'data zamówienia';



CREATE TABLE IF NOT EXISTS "public"."products" (
    "id" bigint NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "img" "text",
    "theme" "text",
    "category" "text",
    "is_for_sale" boolean,
    "is_customizable" boolean NOT NULL,
    "track_stock" boolean DEFAULT true
);


ALTER TABLE "public"."products" OWNER TO "postgres";


COMMENT ON TABLE "public"."products" IS 'Lista produktów które sprzedaję';



COMMENT ON COLUMN "public"."products"."is_for_sale" IS 'Czy dany produkt jest na sprzedaż';



CREATE TABLE IF NOT EXISTS "public"."status_states" (
    "id" bigint NOT NULL,
    "name" "text"
);


ALTER TABLE "public"."status_states" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."get_orders_with_items2" AS
 SELECT "o"."id" AS "order_id",
    "o"."platform",
    "o"."country",
    "o"."city",
    "o"."value",
    "o"."date",
    "o"."created_at",
    "o"."shipping_label",
    "ss"."name" AS "status",
    "json_agg"(DISTINCT "jsonb_build_object"('product_id', "p"."id", 'name', "p"."name", 'price', "oi"."price", 'quantity', "oi"."quantity", 'img', "p"."img", 'theme', "p"."theme")) AS "items"
   FROM ((("public"."orders" "o"
     LEFT JOIN "public"."order_item" "oi" ON (("oi"."order_id" = "o"."id")))
     LEFT JOIN "public"."products" "p" ON (("p"."id" = "oi"."product_id")))
     LEFT JOIN "public"."status_states" "ss" ON (("ss"."id" = "o"."status_id")))
  GROUP BY "o"."id", "o"."platform", "o"."country", "o"."city", "o"."value", "o"."date", "o"."created_at", "o"."shipping_label", "ss"."name"
  ORDER BY "o"."date" DESC, "o"."created_at" DESC;


ALTER VIEW "public"."get_orders_with_items2" OWNER TO "postgres";


ALTER TABLE "public"."orders" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."orders_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."products" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."products_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."purchase_items" (
    "id" bigint NOT NULL,
    "purchase_id" bigint,
    "product_id" bigint,
    "quantity" bigint NOT NULL,
    "price_per_unit" double precision NOT NULL
);


ALTER TABLE "public"."purchase_items" OWNER TO "postgres";


ALTER TABLE "public"."purchase_items" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."purchase_items_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."purchase_orders" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "purchase_date" "date" DEFAULT CURRENT_DATE,
    "supplier" "text",
    "platform" "text",
    "invoice_path" "text",
    "total_value" numeric(10,2)
);


ALTER TABLE "public"."purchase_orders" OWNER TO "postgres";


ALTER TABLE "public"."purchase_orders" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."purchase_orders_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."purchases" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "product_id" bigint,
    "quantity" bigint,
    "price_per_unit" double precision,
    "purchase_date" "date"
);


ALTER TABLE "public"."purchases" OWNER TO "postgres";


COMMENT ON TABLE "public"."purchases" IS 'Zakupy towaru';



ALTER TABLE "public"."purchases" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."purchases_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."order_item" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."sales_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE "public"."status_states" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."status_states_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE ONLY "public"."shipping_companies"
    ADD CONSTRAINT "Courier_companies_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."purchase_items"
    ADD CONSTRAINT "purchase_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."purchase_orders"
    ADD CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."purchases"
    ADD CONSTRAINT "purchases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_item"
    ADD CONSTRAINT "sales_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."status_states"
    ADD CONSTRAINT "status_states_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_item"
    ADD CONSTRAINT "order_item_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_shipping_company_fkey" FOREIGN KEY ("shipping_company") REFERENCES "public"."shipping_companies"("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "public"."status_states"("id");



ALTER TABLE ONLY "public"."purchase_items"
    ADD CONSTRAINT "purchase_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id");



ALTER TABLE ONLY "public"."purchase_items"
    ADD CONSTRAINT "purchase_items_purchase_id_fkey" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchase_orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."purchases"
    ADD CONSTRAINT "purchases_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id");



ALTER TABLE ONLY "public"."order_item"
    ADD CONSTRAINT "sales_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id");



CREATE POLICY "All" ON "public"."products" USING (true);



CREATE POLICY "All" ON "public"."purchases" USING (true);



CREATE POLICY "Enable insert for authenticated users only" ON "public"."order_item" FOR INSERT WITH CHECK (true);



CREATE POLICY "Enable insert for authenticated users only" ON "public"."orders" FOR INSERT WITH CHECK (true);



CREATE POLICY "Enable read access for all users" ON "public"."order_item" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."orders" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."products" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."shipping_companies" USING (true);



CREATE POLICY "Enable read access for all users" ON "public"."status_states" FOR SELECT USING (true);



CREATE POLICY "Policy with table joins" ON "public"."orders" FOR UPDATE USING (true);



ALTER TABLE "public"."order_item" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."orders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."products" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."purchases" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."shipping_companies" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."status_states" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";






ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."order_item";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."orders";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."products";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."purchase_items";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."purchase_orders";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."purchases";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

























































































































































GRANT ALL ON FUNCTION "public"."get_all_products_with_stock"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_all_products_with_stock"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_all_products_with_stock"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_bestsellers"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_bestsellers"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_bestsellers"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_dashboard_kpis"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_dashboard_kpis"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_dashboard_kpis"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_dashboard_kpis_with_trend"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_dashboard_kpis_with_trend"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_dashboard_kpis_with_trend"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_financial_stats"("p_months_back" integer, "p_ignored_categories" "text"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."get_financial_stats"("p_months_back" integer, "p_ignored_categories" "text"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_financial_stats"("p_months_back" integer, "p_ignored_categories" "text"[]) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_monthly_revenue"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_monthly_revenue"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_monthly_revenue"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_monthly_revenue_v2"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_monthly_revenue_v2"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_monthly_revenue_v2"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_orders_with_items"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_orders_with_items"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orders_with_items"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_total_lifetime_profit"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_total_lifetime_profit"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_total_lifetime_profit"() TO "service_role";


















GRANT ALL ON TABLE "public"."shipping_companies" TO "anon";
GRANT ALL ON TABLE "public"."shipping_companies" TO "authenticated";
GRANT ALL ON TABLE "public"."shipping_companies" TO "service_role";



GRANT ALL ON SEQUENCE "public"."Courier_companies_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."Courier_companies_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."Courier_companies_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."order_item" TO "anon";
GRANT ALL ON TABLE "public"."order_item" TO "authenticated";
GRANT ALL ON TABLE "public"."order_item" TO "service_role";



GRANT ALL ON TABLE "public"."orders" TO "anon";
GRANT ALL ON TABLE "public"."orders" TO "authenticated";
GRANT ALL ON TABLE "public"."orders" TO "service_role";



GRANT ALL ON TABLE "public"."products" TO "anon";
GRANT ALL ON TABLE "public"."products" TO "authenticated";
GRANT ALL ON TABLE "public"."products" TO "service_role";



GRANT ALL ON TABLE "public"."status_states" TO "anon";
GRANT ALL ON TABLE "public"."status_states" TO "authenticated";
GRANT ALL ON TABLE "public"."status_states" TO "service_role";



GRANT ALL ON TABLE "public"."get_orders_with_items2" TO "anon";
GRANT ALL ON TABLE "public"."get_orders_with_items2" TO "authenticated";
GRANT ALL ON TABLE "public"."get_orders_with_items2" TO "service_role";



GRANT ALL ON SEQUENCE "public"."orders_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."orders_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."orders_id_seq" TO "service_role";



GRANT ALL ON SEQUENCE "public"."products_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."products_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."products_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."purchase_items" TO "anon";
GRANT ALL ON TABLE "public"."purchase_items" TO "authenticated";
GRANT ALL ON TABLE "public"."purchase_items" TO "service_role";



GRANT ALL ON SEQUENCE "public"."purchase_items_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."purchase_items_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."purchase_items_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."purchase_orders" TO "anon";
GRANT ALL ON TABLE "public"."purchase_orders" TO "authenticated";
GRANT ALL ON TABLE "public"."purchase_orders" TO "service_role";



GRANT ALL ON SEQUENCE "public"."purchase_orders_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."purchase_orders_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."purchase_orders_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."purchases" TO "anon";
GRANT ALL ON TABLE "public"."purchases" TO "authenticated";
GRANT ALL ON TABLE "public"."purchases" TO "service_role";



GRANT ALL ON SEQUENCE "public"."purchases_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."purchases_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."purchases_id_seq" TO "service_role";



GRANT ALL ON SEQUENCE "public"."sales_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."sales_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."sales_id_seq" TO "service_role";



GRANT ALL ON SEQUENCE "public"."status_states_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."status_states_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."status_states_id_seq" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";






























drop extension if exists "pg_net";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.get_monthly_revenue_v2()
 RETURNS TABLE(month_label text, income double precision, cost double precision, profit double precision)
 LANGUAGE sql
AS $function$-- 1. Stwórz oś czasu (ostatnie 14 miesięcy)
WITH all_months AS (
    SELECT date_trunc('month', generated_date) AS month
    FROM generate_series(
        NOW() - INTERVAL '14 months',
        NOW(),
        '1 month'::interval
    ) generated_date
),

-- 2. Miesięczny przychód NETTO (bez zmian)
monthly_net_income AS (
    SELECT
        date_trunc('month', date) AS month,
        SUM(
            value 
            - (COALESCE(platform_fees, 0) + COALESCE(shipping_cost, 0))
        ) AS net_income
    FROM orders
    WHERE status_id != 5 -- Ignorujemy anulowane
    GROUP BY 1
),

-- 3. POPRAWIONA LOGIKA KOSZTÓW: Sumujemy pozycje (purchase_items)
-- Dzięki temu mamy pewność, że każda sztuka towaru jest policzona
monthly_purchase_cost AS (
    SELECT
        date_trunc('month', po.purchase_date) AS month,
        SUM(pi.quantity * pi.price_per_unit) AS cost
    FROM purchase_items pi
    JOIN purchase_orders po ON pi.purchase_id = po.id
    -- Jeśli chcesz widzieć TYLKO wydatki zewnętrzne (bez produkcji), 
    -- odkomentuj poniższą linię:
    -- WHERE po.platform = 'Zakup zewnętrzny'
    GROUP BY 1
)

-- 4. Połącz wszystko
SELECT
    TO_CHAR(m.month, 'YYYY-MM') AS month_label,
    COALESCE(i.net_income, 0)::float8 AS income,
    COALESCE(p.cost, 0)::float8 AS cost,
    (COALESCE(i.net_income, 0) - COALESCE(p.cost, 0))::float8 AS profit
FROM all_months m
LEFT JOIN monthly_net_income i ON m.month = i.month
LEFT JOIN monthly_purchase_cost p ON m.month = p.month
WHERE m.month <= date_trunc('month', NOW())
ORDER BY m.month ASC
LIMIT 16;$function$
;


  create policy "Give anon users access to JPG images in folder 1ffg0oo_0"
  on "storage"."objects"
  as permissive
  for select
  to public
using (((bucket_id = 'images'::text) AND (storage.extension(name) = 'jpg'::text) AND (lower((storage.foldername(name))[1]) = 'public'::text) AND (auth.role() = 'anon'::text)));



  create policy "Give anon users access to JPG images in folder 1ffg0oo_1"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check (((bucket_id = 'images'::text) AND (storage.extension(name) = 'jpg'::text) AND (lower((storage.foldername(name))[1]) = 'public'::text) AND (auth.role() = 'anon'::text)));



  create policy "Give anon users access to JPG images in folder 1ffg0oo_2"
  on "storage"."objects"
  as permissive
  for update
  to public
using (((bucket_id = 'images'::text) AND (storage.extension(name) = 'jpg'::text) AND (lower((storage.foldername(name))[1]) = 'public'::text) AND (auth.role() = 'anon'::text)));



  create policy "Upload 1ffg0oo_0"
  on "storage"."objects"
  as permissive
  for insert
  to anon, authenticated, service_role, supabase_etl_admin, supabase_read_only_user, supabase_realtime_admin, supabase_replication_admin
with check ((bucket_id = 'images'::text));



  create policy "all 1k7g0ul_0"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check ((bucket_id = 'shippingLabels'::text));



  create policy "all 1k7g0ul_1"
  on "storage"."objects"
  as permissive
  for select
  to public
using ((bucket_id = 'shippingLabels'::text));



  create policy "all 1k7g0ul_2"
  on "storage"."objects"
  as permissive
  for update
  to public
using ((bucket_id = 'shippingLabels'::text));



  create policy "all 1k7g0ul_3"
  on "storage"."objects"
  as permissive
  for delete
  to public
using ((bucket_id = 'shippingLabels'::text));



  create policy "all 1m22olc_0"
  on "storage"."objects"
  as permissive
  for select
  to public
using ((bucket_id = 'customizations'::text));



  create policy "all 1m22olc_1"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check ((bucket_id = 'customizations'::text));



  create policy "all 1m22olc_2"
  on "storage"."objects"
  as permissive
  for update
  to public
using ((bucket_id = 'customizations'::text));



  create policy "all 1m22olc_3"
  on "storage"."objects"
  as permissive
  for delete
  to public
using ((bucket_id = 'customizations'::text));



  create policy "all aj13hi_0"
  on "storage"."objects"
  as permissive
  for select
  to public
using ((bucket_id = 'invoices'::text));



  create policy "all aj13hi_1"
  on "storage"."objects"
  as permissive
  for insert
  to public
with check ((bucket_id = 'invoices'::text));



  create policy "all aj13hi_2"
  on "storage"."objects"
  as permissive
  for update
  to public
using ((bucket_id = 'invoices'::text));



  create policy "all aj13hi_3"
  on "storage"."objects"
  as permissive
  for delete
  to public
using ((bucket_id = 'invoices'::text));



