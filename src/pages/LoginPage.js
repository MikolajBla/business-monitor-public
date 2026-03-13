import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Lock, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleGuestLogin = async () => {
    try {
      setIsLoading(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: "quest@demo.pl",
        password: "demo123",
      });

      if (error) throw error;

      toast.success("Zalogowano jako Gość!");
    } catch (error) {
      console.error("Błąd logowania gościa:", error);
      toast.error("Nie udało się zalogować na konto demo.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) {
        toast.error("Błędny e-mail lub hasło");
        console.error("Błąd logowania:", error.message);
      } else {
        toast.success("Zalogowano pomyślnie!");
      }
    } catch (err) {
      toast.error("Wystąpił nieoczekiwany błąd sieci.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#F8F9FA]">
      <div className="w-full max-w-sm p-8 bg-white rounded-lg border border-[#E0E0E0] shadow-sm">
        <div className="flex flex-col items-center">
          <div className="p-3 bg-primary/10 rounded-full mb-4">
            <Lock className="w-6 h-6 text-[#007BFF]" />
          </div>
          <h1 className="text-2xl font-semibold text-[#212529] mb-4">
            Dostęp Chroniony
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@poczta.pl"
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Hasło</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={isLoading}
            />
          </div>

          <Button
            type="submit"
            className="w-full text-lg py-6 mt-4"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              "Zaloguj się"
            )}
          </Button>

          <div className="mt-6 border-t border-gray-200 pt-6">
            <p className="text-sm text-center text-gray-600 mb-4">
              Jesteś tu tylko w celach rekrutacyjnych?
            </p>
            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={isLoading}
              className="w-full flex justify-center py-2 px-4 border border-indigo-600 rounded-md shadow-sm text-sm font-medium text-indigo-600 bg-white hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            >
              {isLoading ? "Logowanie..." : "Zaloguj jako Gość (Live Demo)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
