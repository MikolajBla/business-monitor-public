-- Tworzenie bucketów, jeśli nie istnieją
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('images', 'images', true),
  ('invoices', 'invoices', true),
  ('shippingLabels', 'shippingLabels', true)
ON CONFLICT (id) DO NOTHING;