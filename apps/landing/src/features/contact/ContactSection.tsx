import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";

type SubmitState = "idle" | "submitting" | "success" | "error";

export function ContactSection() {
  const [submitState, setSubmitState] = useState<SubmitState>("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setSubmitState("submitting");

    try {
      const response = await fetch("/api/pilot-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: String(formData.get("name") ?? "").trim(),
          organization: String(formData.get("organization") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          message: String(formData.get("message") ?? "").trim() || undefined,
        }),
      });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      form.reset();
      setSubmitState("success");
    } catch {
      setSubmitState("error");
    }
  }

  return (
    <section className="section section--contact" id="contact">
      <div className="contact-panel reveal">
        <div className="contact-panel__orb" />
        <div className="contact-copy">
          <span className="eyebrow">
            <span />
            Хамтын ажиллагаа
          </span>
          <h2>
            Илүү ухаалаг зогсоолыг <em>хамтдаа</em> бүтээе.
          </h2>
          <p>
            SmartParking шийдлийг байгууллагынхаа хэрэгцээнд нэвтрүүлэх, туршилтад хамтрах эсвэл
            төслийн талаар дэлгэрэнгүй мэдээлэл авах хүсэлтээ илгээнэ үү.
          </p>
          <div className="contact-proof">
            <CheckCircle2 />
            <span>
              <strong>Хүсэлт шууд бүртгэгдэнэ</strong>
              <small>Операторын хяналтын самбарт харагдана.</small>
            </span>
          </div>
        </div>
        <form className="pilot-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="pilot-name">Нэр</label>
            <input
              id="pilot-name"
              name="name"
              autoComplete="name"
              required
              maxLength={100}
              placeholder="Таны нэр"
            />
          </div>
          <div className="form-field">
            <label htmlFor="pilot-organization">Байгууллага</label>
            <input
              id="pilot-organization"
              name="organization"
              autoComplete="organization"
              required
              maxLength={200}
              placeholder="Байгууллагын нэр"
            />
          </div>
          <div className="form-field">
            <label htmlFor="pilot-email">Имэйл</label>
            <input
              id="pilot-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="name@company.mn"
            />
          </div>
          <div className="form-field">
            <label htmlFor="pilot-message">
              Зурвас <span>(заавал биш)</span>
            </label>
            <textarea
              id="pilot-message"
              name="message"
              maxLength={2000}
              rows={4}
              placeholder="Хэрэгцээ, байршлынхаа талаар товч бичнэ үү."
            />
          </div>
          <Button variant="light" type="submit" disabled={submitState === "submitting"}>
            <MessageCircle />
            {submitState === "submitting" ? "Илгээж байна…" : "Хүсэлт илгээх"}
            <ArrowRight />
          </Button>
          <div className="form-status" aria-live="polite">
            {submitState === "success" && (
              <span className="form-status--success">Хүсэлт амжилттай илгээгдлээ. Баярлалаа.</span>
            )}
            {submitState === "error" && (
              <span className="form-status--error">
                Хүсэлт илгээж чадсангүй. Серверийн холболтыг шалгаад дахин оролдоно уу.
              </span>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
