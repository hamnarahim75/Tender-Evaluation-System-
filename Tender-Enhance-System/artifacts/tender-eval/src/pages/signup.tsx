import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Shield, CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function SignUp() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create account");
      }
      localStorage.setItem("user_token", data.token);
      toast({ title: "Account created successfully" });
      setLocation("/dashboard");
    } catch (err) {
      toast({
        title: "Sign up failed",
        description: err instanceof Error ? err.message : "Could not create account",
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
          <h2 className="text-2xl font-bold mb-3">Start evaluating tenders smarter</h2>
          <p className="text-sm text-white/70 mb-8 leading-relaxed">
            Create your account to access AI-powered tender evaluation tools for Karnataka Government procurement.
          </p>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> Free to get started
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> No technical setup required
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> Instant AI evaluation
            </div>
            <div className="flex items-center gap-3 text-sm text-white/70">
              <CheckCircle className="h-4 w-4 text-primary" /> Full audit trail included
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
          <h1 className="text-xl font-bold text-center mb-1">Create your account</h1>
          <p className="text-sm text-muted-foreground text-center mb-6">Join the Karnataka procurement platform</p>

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
              <Label htmlFor="name" className="text-sm font-medium">Full name</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="h-10"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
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
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="h-10"
                required
              />
            </div>
            <Button type="submit" className="w-full h-10 bg-primary hover:bg-primary/90" disabled={loading}>
              {loading ? "Creating..." : <>Continue <ArrowRight className="h-4 w-4 ml-1" /></>}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-4">
            Already have an account?{" "}
            <Link href="/signin">
              <span className="text-primary font-medium cursor-pointer hover:underline">Sign in</span>
            </Link>
          </p>
          <p className="text-center text-xs text-orange-500 mt-3">Development mode</p>
        </div>
      </div>
    </div>
  );
}
