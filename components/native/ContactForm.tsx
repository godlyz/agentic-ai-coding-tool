"use client";
// The contact form. Posts to the site's own Worker (/api/_site/contact),
// which validates again, strips HTML and keeps the message in the site's
// D1 database; the status line says whether the message was stored. Field
// problems are named next to their field; the status line is the single
// live region.
import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Status = "idle" | "sending" | "success" | "error";

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, "");
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [status, setStatus] = useState<Status>("idle");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [messageInvalid, setMessageInvalid] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = stripHtml(String(data.get("name") ?? "")).trim().slice(0, 200);
    const email = String(data.get("email") ?? "").trim();
    const kind = String(data.get("kind") ?? "correction");
    const message = stripHtml(String(data.get("message") ?? "")).trim();

    const emailOk = EMAIL_PATTERN.test(email) && email.length <= 254;
    const messageOk = message.length >= 10 && message.length <= 4000;
    setEmailInvalid(!emailOk);
    setMessageInvalid(!messageOk);
    if (!emailOk || !messageOk) {
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, kind, message, path: "/contact/" }),
      });
      if (response.ok) {
        form.reset();
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  const state = status === "sending" ? "working" : status === "success" ? "success" : status === "error" ? "error" : "idle";
  const statusText =
    status === "success" ? t.stored : status === "sending" ? t.sending : status === "error" && !emailInvalid && !messageInvalid ? t.failed : "";

  return (
    <form
      className="ss-form"
      data-shipsite-contact
      data-capability="contact-form-send"
      data-operation="text-transform"
      data-state={state}
      noValidate
      onSubmit={onSubmit}
    >
      <div className="ss-field">
        <label className="ss-field-label" htmlFor="cf-name">
          {t.nameLabel} <span className="ss-optional">({t.nameOptional})</span>
        </label>
        <input id="cf-name" name="name" type="text" autoComplete="name" maxLength={200} />
      </div>

      <div className="ss-field">
        <label className="ss-field-label" htmlFor="cf-email">
          {t.emailLabel}
        </label>
        <input
          id="cf-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          aria-invalid={emailInvalid || undefined}
          aria-describedby={emailInvalid ? "cf-email-hint" : undefined}
          className={emailInvalid ? "ss-invalid" : undefined}
        />
        {emailInvalid ? (
          <p className="ss-hint" id="cf-email-hint">
            {t.invalidEmail}
          </p>
        ) : null}
      </div>

      <div className="ss-field">
        <label className="ss-field-label" htmlFor="cf-kind">
          {t.kindLabel}
        </label>
        <select id="cf-kind" name="kind" defaultValue="correction">
          <option value="correction">{t.kindCorrection}</option>
          <option value="tool">{t.kindTool}</option>
          <option value="sponsorship">{t.kindSponsorship}</option>
          <option value="privacy">{t.kindPrivacy}</option>
        </select>
      </div>

      <div className="ss-field">
        <label className="ss-field-label" htmlFor="cf-message">
          {t.messageLabel}
        </label>
        <textarea
          id="cf-message"
          name="message"
          rows={6}
          required
          maxLength={4000}
          aria-invalid={messageInvalid || undefined}
          aria-describedby={messageInvalid ? "cf-message-hint" : undefined}
          className={messageInvalid ? "ss-invalid" : undefined}
        />
        {messageInvalid ? (
          <p className="ss-hint" id="cf-message-hint">
            {t.invalidMessage}
          </p>
        ) : null}
      </div>

      <button className="ss-primary ss-submit" type="submit" disabled={status === "sending"} aria-busy={status === "sending"}>
        {status === "sending" ? t.sending : t.submit}
      </button>

      <p className="ss-form-status" data-shipsite-status role="status" aria-live="polite" data-state={state}>
        {statusText}
      </p>
    </form>
  );
}
