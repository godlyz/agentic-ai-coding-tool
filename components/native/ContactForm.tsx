"use client";

import { useState } from "react";
import { formatMessage } from "../../lib/ui-strings";
import type { UiStrings } from "../../lib/ui-strings";
import { Field, PrimaryAction } from "@/components/Layout";

export default function ContactForm({ t }: { t: UiStrings }) {
  const [topic, setTopic] = useState("price");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"" | "sent" | "empty" | "badmail" | "failed" | "offline">("");
  const [sending, setSending] = useState(false);
  const state = sending ? "working" : status === "sent" ? "success" : status ? "error" : "idle";
  const line = status === "sent" ? t.contactSent : status === "empty" ? t.contactEmpty : status === "badmail" ? t.contactEmailInvalid : status === "failed" ? t.contactFailed : status === "offline" ? t.contactOffline : "";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    if (!message.trim()) { setStatus("empty"); return; }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setStatus("badmail"); return; }
    setSending(true); setStatus("");
    try {
      const res = await fetch("/api/_site/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic, message, email, path: window.location.pathname }) });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (res.ok && data.ok) setStatus("sent"); else setStatus("failed");
    } catch {
      setStatus("offline");
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="tool" aria-label={t.contactLabel} className="contact-form" data-capability="contact-message" data-operation="contact-message" data-state={state} data-error={state === "error" ? (status === "empty" ? "empty_message" : status === "badmail" ? "invalid_email" : "send_failed") : undefined} data-shipsite-manual-tasks="">
      <form data-shipsite-contact="" onSubmit={submit} noValidate>
        <Field label={t.contactTopic} htmlFor="cf-topic">
          <select id="cf-topic" name="topic" data-input="topic" data-tool-input="topic" value={topic} onChange={(e) => { setTopic(e.target.value); setStatus(""); }}>
            <option value="price">{t.topicPrice}</option>
            <option value="missing">{t.topicMissing}</option>
            <option value="privacy">{t.topicPrivacy}</option>
            <option value="other">{t.topicOther}</option>
          </select>
        </Field>
        <Field label={t.contactMessage} htmlFor="cf-message">
          <textarea id="cf-message" name="message" data-input="message" data-tool-input="message" rows={5} required value={message} placeholder={t.contactMessagePlaceholder} onChange={(e) => { setMessage(e.target.value); if (status === "empty" && e.target.value.trim()) setStatus(""); }} />
        </Field>
        {state === "error" && status === "empty" ? <p className="site-error" role="alert" data-error-message="">{t.contactEmpty}</p> : null}
        <Field label={t.contactEmail} htmlFor="cf-email">
          <p className="site-fieldnote site-fieldhint">{t.contactEmailOptional}</p>
          <input id="cf-email" name="email" type="email" data-input="email" value={email} aria-invalid={status === "badmail" || undefined} aria-describedby="cf-mail-note" onChange={(e) => { setEmail(e.target.value); if (status === "badmail") setStatus(""); }} />
          {status === "badmail" ? <p id="cf-mail-note" className="site-error" role="alert" data-error-message="">{t.contactEmailInvalid}</p> : null}
        </Field>
        <PrimaryAction type="submit" onClick={() => undefined} data-action="send" aria-busy={sending}>
          {sending ? t.contactSending : t.contactSend}
        </PrimaryAction>
        <p className="contact-status" data-shipsite-status="" role="status" aria-live="polite" data-tool-output="">{line}</p>
      </form>
    </section>
  );
}
