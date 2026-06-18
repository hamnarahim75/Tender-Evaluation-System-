import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Shield, CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useUserAuth } from "@/context/user-auth";

export default function SignIn() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { login } = useUserAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast({ title: "Signed in successfully" });
      setLocation("/dashboard");
    } catch (err) {
      toast({
        title: "Login failed",
        description: err instanceof Error ? err.message : "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left side - Branding */}
      <div className="hidden md:flex w-1/2 flex-col bg-gradient-to-br from-[#0f2937] to-[#1a4a3e] text-white p-12 justify-center relative overflow-hidden">
        <div className="absolute top-6 left-6 flex items-center gap-2">
          <div className="h-7 w-7 rounded bg-primary flex items-center justify-center">
            <Shield className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold">K-TenderEval</span>
        </div>
        <div className="max-w-sm">
          <p className="text-lg italic text-white/80 leading-relaxed mb-8">
            "Transparent, evidence-based procurement evaluation for a more accountable government."
          </p>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> AI criteria extraction
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> Criterion-level audit trail
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> Explainable decisions
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> Export-ready reports
            </div>
          </div>
        </div>
        <div className="absolute bottom-6 left-6 text-[10px] text-white/40">
          Government of Karnataka &bull; Secure Platform
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex w-full md:w-1/2 items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="flex items-center justify-center mb-6">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
          </div>
          <h1 className="text-xl font-bold text-center mb-1">Welcome back</h1>
          <p className="text-sm text-muted-foreground text-center mb-6">Sign in to K-TenderEval</p>

          <Button variant="outline" className="w-full mb-4 justify-center gap-2">
            <img src="https://www.google.com/favicon.ico" alt="" className="h-4 w-4" />
            Continue with Google
          </Button>

          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">or</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              </div>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="h-10"
                required
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <span className="text-[10px] text-muted-foreground">Last used</span>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-10"
                required
              />
            </div>
            <Button type="submit" className="w-full h-10 bg-primary hover:bg-primary/90" disabled={loading}>
              {loading ? "Signing in..." : <>Continue <ArrowRight className="h-4 w-4 ml-1" /></>}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-4">
            Don't have an account?{" "}
            <Link href="/signup">
              <span className="text-primary font-medium cursor-pointer hover:underline">Sign up</span>
            </Link>
          </p>
          <p className="text-center text-xs text-orange-500 mt-3">Development mode</p>
        </div>
      </div>
    </div>
  );
}
