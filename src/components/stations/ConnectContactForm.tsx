import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Send } from "lucide-react";

interface ConnectContactFormProps {
  onBack: () => void;
}

type SubmitState = "idle" | "submitting" | "success" | "error";

const MAX_MESSAGE_LENGTH = 2000;

/**
 * Integrated Phase 8B contact form rendered directly inside the Connect Terminal
 * station card without redirecting away from the 3D railway simulation.
 * Submits directly to `/api/contact` (server-side Brevo integration).
 */
export function ConnectContactForm({ onBack }: ConnectContactFormProps) {
  const [status, setStatus] = useState<SubmitState>("idle");
  const [errorText, setErrorText] = useState("");
  const [values, setValues] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim());
  const isFormValid =
    values.name.trim().length > 1 &&
    isEmailValid &&
    values.subject.trim().length > 1 &&
    values.message.trim().length > 4 &&
    values.message.length <= MAX_MESSAGE_LENGTH;

  const updateField =
    (field: keyof typeof values) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((prev) => ({ ...prev, [field]: e.target.value }));
      if (status === "error") {
        setStatus("idle");
        setErrorText("");
      }
    };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "submitting") return;

    if (!isFormValid) {
      setStatus("error");
      setErrorText(
        "Please enter a valid name, email address, subject, and message (at least 5 characters)."
      );
      return;
    }

    setStatus("submitting");
    setErrorText("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof payload?.error === "string" && payload.error.trim().length > 0
            ? payload.error
            : `Unable to send message right now (HTTP ${res.status}).`
        );
      }

      setStatus("success");
      setValues({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus("error");
      setErrorText(
        err instanceof Error
          ? err.message
          : "Network error while contacting the mail service. Please try again."
      );
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back</span>
        </button>
        <span className="mono text-[10px] uppercase tracking-wider text-teal-300">
          Direct Message
        </span>
      </div>

      {status === "success" ? (
        <div
          role="status"
          className="rounded-2xl border border-teal-400/35 bg-teal-400/12 p-4 text-sm text-slate-100"
        >
          <div className="flex items-center gap-2 font-semibold text-teal-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Message sent</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
            Thanks for reaching out. Your note has been delivered directly and I&apos;ll get back to
            you soon.
          </p>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="mt-3 rounded-lg border border-white/20 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
          <div>
            <label
              htmlFor="station-contact-name"
              className="mb-1 block text-[11px] font-medium text-slate-300"
            >
              Full Name
            </label>
            <input
              id="station-contact-name"
              name="name"
              type="text"
              required
              maxLength={120}
              value={values.name}
              onChange={updateField("name")}
              placeholder="Your full name"
              className="w-full rounded-xl border border-white/15 bg-[#071627] px-3 py-2 text-xs text-white placeholder:text-slate-400/70 focus-visible:border-teal-400 focus-visible:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="station-contact-email"
              className="mb-1 block text-[11px] font-medium text-slate-300"
            >
              Email Address
            </label>
            <input
              id="station-contact-email"
              name="email"
              type="email"
              required
              maxLength={160}
              value={values.email}
              onChange={updateField("email")}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-[#071627] px-3 py-2 text-xs text-white placeholder:text-slate-400/70 focus-visible:border-teal-400 focus-visible:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="station-contact-subject"
              className="mb-1 block text-[11px] font-medium text-slate-300"
            >
              Subject
            </label>
            <input
              id="station-contact-subject"
              name="subject"
              type="text"
              required
              maxLength={160}
              value={values.subject}
              onChange={updateField("subject")}
              placeholder="Internship opportunity / Project collaboration"
              className="w-full rounded-xl border border-white/15 bg-[#071627] px-3 py-2 text-xs text-white placeholder:text-slate-400/70 focus-visible:border-teal-400 focus-visible:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="station-contact-message"
                className="text-[11px] font-medium text-slate-300"
              >
                Message
              </label>
              <span className="mono text-[10px] text-slate-400">
                {values.message.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>
            <textarea
              id="station-contact-message"
              name="message"
              required
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              value={values.message}
              onChange={updateField("message")}
              placeholder="Tell me a little about what you're working on..."
              className="w-full resize-none rounded-xl border border-white/15 bg-[#071627] px-3 py-2 text-xs text-white placeholder:text-slate-400/70 focus-visible:border-teal-400 focus-visible:outline-none"
            />
          </div>

          {status === "error" && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
              <span>{errorText}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={status === "submitting"}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2dd4bf] px-4 py-2.5 text-xs font-bold text-[#052028] shadow-[0_6px_20px_rgba(45,212,191,0.28)] transition-colors hover:bg-[#5eead4] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {status === "submitting" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Sending Message...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send Message</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
