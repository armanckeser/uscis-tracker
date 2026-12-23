import { useRef, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { Overlay } from "../../components/Overlay";
import { patchPerson } from "../../lib/api";
import type { PersonRecord, RefreshSummary } from "../../lib/types";
import type { ShowToast } from "../../hooks/useToast";
import { formatDay } from "../../../shared/predict";
import { CATEGORY_OPTIONS, COUNTRY_OPTIONS, categoryName, countryName } from "../../lib/uscisCopy";

const EMPLOYMENT = CATEGORY_OPTIONS.filter((option) => option.group === "Employment");
const FAMILY = CATEGORY_OPTIONS.filter((option) => option.group === "Family");

/**
 * One person: their name, and the category, country and priority date the
 * predictions need. The USCIS payload carries none of those, so this sheet is the
 * only way they get in. A derivative points at a principal and inherits whatever
 * they leave blank.
 */
export function PersonSheet({
  person,
  people,
  refresh,
  showToast,
  onRemove,
  onClose,
}: {
  person: PersonRecord;
  people: PersonRecord[];
  refresh: RefreshSummary;
  showToast: ShowToast;
  onRemove: () => void;
  onClose: () => void;
}) {
  const { profile } = person;
  const [name, setName] = useState(person.name);
  const [principalId, setPrincipalId] = useState(profile.principalPersonId ?? "");
  const [category, setCategory] = useState(profile.category ?? "");
  const [chargeability, setChargeability] = useState(profile.chargeability ?? "");
  const [priorityDate, setPriorityDate] = useState(profile.priorityDate ?? "");
  const [busy, setBusy] = useState(false);
  const removing = useRef(false);

  const others = people.filter((candidate) => candidate.id !== person.id);
  const principal = others.find((candidate) => candidate.id === principalId) ?? null;
  const immediate = /^(IR|CR)/.test(category || (principal?.profile.effective.category ?? ""));
  const blank = principal ? `Same as ${principal.name}` : "Choose";

  const inheritedCategory = principal?.profile.effective.category;
  const inheritedCountry = principal?.profile.effective.chargeability;
  const inheritedDate = principal?.profile.effective.priorityDate;

  async function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    setBusy(true);
    try {
      await patchPerson(person.id, {
        name: name.trim(),
        category: category || null,
        chargeability: immediate ? null : chargeability || null,
        priority_date: immediate ? null : priorityDate || null,
        principal_person_id: principalId || null,
      });
      await refresh(true);
      showToast("success", `${name.trim()} is updated.`);
      close();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  // The question opens once this sheet is gone: two at once would fight over focus and scroll.
  function handleClosed() {
    onClose();
    if (removing.current) onRemove();
  }

  return (
    <Overlay variant="sheet" labelledBy="profile-title" onClose={handleClosed}>
      {(close) => (
        <form className="sheet-body" onSubmit={(event) => void handleSubmit(event, close)}>
          <div className="sheet-head">
            <h2 id="profile-title">Edit {person.name}</h2>
            <button type="button" className="icon-button" onClick={close} aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <label className="field">
            <span>Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} autoComplete="off" autoCorrect="off" spellCheck={false} />
          </label>

          {others.length > 0 && (
            <label className="field">
              <span>Shares a priority date with</span>
              <select value={principalId} onChange={(event) => setPrincipalId(event.target.value)}>
                <option value="">Nobody, they have their own</option>
                {others.map((other) => (
                  <option key={other.id} value={other.id}>
                    {other.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{inheritedCategory ? `${blank} (${categoryName(inheritedCategory)})` : blank}</option>
              <optgroup label="Employment">
                {EMPLOYMENT.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Family">
                {FAMILY.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          {!immediate && (
            <>
              <label className="field">
                <span>Country of chargeability</span>
                <select value={chargeability} onChange={(event) => setChargeability(event.target.value)}>
                  <option value="">{inheritedCountry ? `${blank} (${countryName(inheritedCountry)})` : blank}</option>
                  {COUNTRY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Priority date</span>
                <input type="date" value={priorityDate} onChange={(event) => setPriorityDate(event.target.value)} />
                <small className="muted">
                  {inheritedDate && !priorityDate ? `Using ${principal?.name}'s: ${formatDay(inheritedDate)}` : "On the I-797 receipt notice or the approved I-140."}
                </small>
              </label>
            </>
          )}

          <button className="button button-primary button-block" type="submit" disabled={busy}>
            {busy && <Loader2 className="spin" size={16} />}
            Save
          </button>
          <button
            type="button"
            className="button button-ghost danger button-block"
            disabled={busy}
            onClick={() => {
              removing.current = true;
              close();
            }}
          >
            Remove person
          </button>
        </form>
      )}
    </Overlay>
  );
}
