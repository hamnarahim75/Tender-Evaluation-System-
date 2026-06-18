import { Link } from "wouter";
import { Shield, ArrowRight, FileText, Users, BarChart3, Lock, CheckCircle, Clock, Zap, TrendingUp, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-4 bg-white border-b">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded bg-primary flex items-center justify-center">
            <Shield className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold text-foreground">K-TenderEval</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/signin">
            <span className="text-sm font-medium text-foreground hover:text-primary cursor-pointer">Sign In</span>
          </Link>
          <Link href="/signup">
            <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 cursor-pointer transition-colors">
              Get Started <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-[#0f2937] to-[#1a4a3e] text-white py-20 px-8 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-medium mb-6">
            <Shield className="h-3.5 w-3.5" />
            Government of Karnataka Procurement System
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-2">
            AI-Powered Tender
          </h1>
          <h1 className="text-4xl md:text-5xl font-bold text-[#10b981] mb-6">
            Evaluation Platform
          </h1>
          <p className="text-white/70 text-lg max-w-xl mx-auto mb-8">
            Automate bidder eligibility analysis for Karnataka Government tenders.
            Extract criteria, evaluate submissions, and generate audit-ready reports — in minutes, not days.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/signup">
              <span className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 cursor-pointer transition-colors">
                Start Evaluating Tenders <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
            <Link href="/signin">
              <span className="inline-flex items-center px-6 py-3 bg-white/10 border border-white/20 text-white font-medium rounded-lg hover:bg-white/20 cursor-pointer transition-colors">
                Sign In to Platform
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-primary py-10 px-8">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <p className="text-3xl font-bold text-white">10x</p>
            <p className="text-xs text-white/70 uppercase tracking-wider mt-1">Faster Evaluation</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">99%</p>
            <p className="text-xs text-white/70 uppercase tracking-wider mt-1">Accuracy Rate</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">100%</p>
            <p className="text-xs text-white/70 uppercase tracking-wider mt-1">Audit Trail</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <p className="text-xs text-white/70 uppercase tracking-wider mt-1">Manual Errors</p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="py-16 px-8 bg-white">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            Everything you need for procurement evaluation
          </h2>
          <p className="text-muted-foreground mb-2">
            Purpose-built for Karnataka Government procurement officers.
          </p>
          <p className="text-muted-foreground mb-12">
            Reduce evaluation time while maintaining full transparency.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-xl border border-border bg-white hover:shadow-lg transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-sm font-bold text-foreground mb-2">Smart Document Parsing</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Paste tender documents and our AI extracts all eligibility criteria automatically — financial, technical, and compliance.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-white hover:shadow-lg transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-sm font-bold text-foreground mb-2">Instant AI Evaluation</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Evaluate all bidders against extracted criteria in seconds. Each decision is explainable with evidence from source documents.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-white hover:shadow-lg transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-sm font-bold text-foreground mb-2">Audit-Ready Reports</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Generate comprehensive reports showing criterion-by-criterion bidder evaluations with confidence scores and reasoning.
              </p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-white hover:shadow-lg transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Lock className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-sm font-bold text-foreground mb-2">Secure & Compliant</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Built for Karnataka Government procurement workflows. Role-based access control with full audit trail.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-16 px-8 bg-gray-50">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-foreground mb-2">How it works</h2>
          <p className="text-muted-foreground mb-12">
            Three steps from tender document to final evaluation report.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div>
              <p className="text-6xl font-bold text-gray-200 mb-4">01</p>
              <h3 className="text-sm font-bold text-foreground mb-2">Upload Tender Document</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Paste the tender text. AI automatically extracts all eligibility criteria — turnover requirements, certifications, experience, compliance documents.
              </p>
            </div>
            <div>
              <p className="text-6xl font-bold text-gray-200 mb-4">02</p>
              <h3 className="text-sm font-bold text-foreground mb-2">Add Bidder Submissions</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Add each bidder's submission document. The system evaluates them against every extracted criterion with detailed reasoning.
              </p>
            </div>
            <div>
              <p className="text-6xl font-bold text-gray-200 mb-4">03</p>
              <h3 className="text-sm font-bold text-foreground mb-2">Review & Export Report</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                View criterion-by-criterion verdicts with confidence scores. Export a complete audit-ready report for procurement files.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-br from-[#0f2937] to-[#1a4a3e] py-16 px-8 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to modernize procurement evaluation?
          </h2>
          <p className="text-white/70 mb-8">
            Join procurement officers across Karnataka using AI to ensure fair, transparent, and auditable bid evaluations.
          </p>
          <Link href="/signup">
            <span className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 cursor-pointer transition-colors">
              Create Your Account <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0f2937] py-6 px-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-primary flex items-center justify-center">
              <Shield className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-bold text-white">K-TenderEval</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-white/50">
            <span>Government of Karnataka</span>
            <span>Department of e-Governance</span>
            <span>AI-Powered Procurement Platform</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-white/50">
            <span className="flex items-center gap-1"><Lock className="h-3 w-3" /> Secure</span>
            <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Transparent</span>
            <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Auditable</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
