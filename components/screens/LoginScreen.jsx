"use client";
import { useState, useEffect } from "react";
import { authService } from "@/services/wmsService";

export default function LoginScreen({ onLoginSuccess, pushToast }) {
  const [email, setEmail] = useState("rajesh.nair@we3wms.in");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demoUsers, setDemoUsers] = useState([]);

  useEffect(() => {
    authService
      .demoUsers()
      .then((res) => setDemoUsers(res.demoUsers || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authService.login(email, password);
      pushToast?.(`Signed in as ${res.user.name} (${res.user.role})`);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface">
      {/* Left Login Panel */}
      <main className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-12 bg-surface border-r border-outline-variant">
        <div className="flex items-center justify-between">
          <img src="/images/we3-logo.png" alt="WE3 Supply Chain Solutions" className="h-10 w-auto object-contain" />
          <span className="px-2.5 py-1 rounded bg-primary-soft text-primary font-label text-label-sm">3PL WMS v2.6</span>
        </div>

        <div className="my-8 max-w-md w-full mx-auto">
          <h1 className="font-headline text-headline-lg text-primary mb-1">Sign in to WE3 WMS</h1>
          <p className="font-body text-body-md text-on-surface-variant mb-6">
            Access multi-client warehouse operations, real-time stock ledger, and fulfilment workflows.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded bg-error-container text-on-error-container font-body text-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-title-md">error</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1.5">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@we3wms.in"
                className="w-full px-3 py-2.5 rounded border border-outline-variant bg-surface text-body-lg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-label text-label-md text-on-surface mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2.5 pr-10 rounded border border-outline-variant bg-surface text-body-lg focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-2.5 top-2.5 text-on-surface-variant hover:text-primary"
                >
                  <span className="material-symbols-outlined text-title-lg">
                    {showPass ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-title-lg">login</span>
              <span>{loading ? "Signing in..." : "Sign In"}</span>
            </button>
          </form>

          {demoUsers.length > 0 && (
            <div className="mt-6 pt-5 border-t border-outline-variant">
              <div className="font-label text-label-sm text-text-secondary uppercase tracking-wider mb-2">
                Seeded Role Profiles (Click to select email)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {demoUsers.map((du) => (
                  <button
                    key={du._id}
                    type="button"
                    onClick={() => setEmail(du.email)}
                    className={`px-2.5 py-1.5 rounded border text-left transition-colors ${
                      email === du.email
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface hover:border-primary"
                    }`}
                  >
                    <div className="font-label text-label-sm truncate">{du.role}</div>
                    <div className="font-mono text-[10px] text-on-surface-variant truncate">{du.email}</div>
                  </button>
                ))}
              </div>
              <p className="mt-2 font-body text-body-sm text-text-secondary">
                See <span className="font-mono">README.md</span> for the seeded prototype password.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-body-sm text-text-secondary border-t border-outline-variant pt-4">
          <span>WE3 Supply Chain Solutions Pvt Ltd</span>
          <span>ISO 27001 • GST Compliant</span>
        </div>
      </main>

      {/* Right Enterprise Showcase Panel */}
      <aside className="hidden lg:flex lg:col-span-7 bg-primary text-on-primary p-12 flex-col justify-between relative overflow-hidden">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 font-label text-label-sm mb-6">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            Enterprise 3PL Operations Platform
          </span>
          <h2 className="font-display text-display-lg mb-4">
            Unified Multi-Client Warehousing, Traceable to Every Bin.
          </h2>
          <p className="font-body text-body-lg text-white/80 leading-relaxed">
            Built for Indian 3PL fulfilment hubs: enforce FEFO batch allocation, atomic stock reservations,
            Code 128 handling-unit labelling, GST invoicing, and role-scoped floor execution.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 max-w-2xl">
          {[
            { icon: "inventory_2", title: "Real-Time Ledger", desc: "Immutable stock movements across On-hand, Reserved & Available buckets." },
            { icon: "qr_code_scanner", title: "Code 128 Labelling", desc: "50×25mm, 50×30mm & 100×50mm thermal label generation & scanning." },
            { icon: "local_shipping", title: "Inbound to Dispatch", desc: "End-to-end ASN → GRN → QC → Put-away → Pick → Pack → Handover." },
            { icon: "receipt_long", title: "3PL GST Billing", desc: "Automated pallet storage, handling & 18% CGST/SGST client invoicing." },
          ].map((card) => (
            <div key={card.title} className="p-4 rounded-md bg-white/10 border border-white/15">
              <span className="material-symbols-outlined text-headline-md text-secondary mb-2">{card.icon}</span>
              <div className="font-label text-title-md mb-1">{card.title}</div>
              <div className="font-body text-body-sm text-white/75">{card.desc}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-6 text-body-sm text-white/70">
          <span>Bhiwandi Hub (WH01)</span>
          <span>•</span>
          <span>Peenya DC (WH02)</span>
          <span>•</span>
          <span>11 RBAC Roles Enforced</span>
        </div>
      </aside>
    </div>
  );
}
