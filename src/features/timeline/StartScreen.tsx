import { FormEvent, useState } from "react";
import { ArrowRight, CalendarDays, Loader2, Lock, Users } from "lucide-react";
import { Link } from "../../components/Link";
import { LOCAL_MODE } from "../../lib/mode";

/** The first thing anyone sees: what this is, and the one field that starts it. */
export function StartScreen({ busy, onAdd }: { busy: boolean; onAdd: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim()) void onAdd(name.trim());
  }

  return (
    <section className="start">
      <div className="start-lede">
        <h1>Know where your green card case stands</h1>
        <p>Your place in the visa line, every USCIS update, and when to expect a decision.</p>
      </div>

      <form className="start-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Who are you tracking?</span>
          <input name="name" value={name} required maxLength={80} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" placeholder="First name" onChange={(event) => setName(event.target.value)} />
        </label>
        <button className="button button-primary" type="submit" disabled={busy}>
          {busy && <Loader2 className="spin" size={16} />}
          Start
        </button>
      </form>
      {LOCAL_MODE && (
        <p className="start-private">
          <Lock size={14} aria-hidden="true" /> Stays in this browser. No account, nothing uploaded.
        </p>
      )}

      <ul className="start-links">
        {LOCAL_MODE && (
          <li>
            <a href="?sample">
              <Users size={18} aria-hidden="true" />
              See a sample household
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </li>
        )}
        <li>
          <Link to="bulletin">
            <CalendarDays size={18} aria-hidden="true" />
            Visa bulletin cutoffs by country
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </section>
  );
}
