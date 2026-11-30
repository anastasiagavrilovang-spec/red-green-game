// The event note editor, shared by the facilitator page and the Records page.
// Saves with the button, and by itself when you tap elsewhere.
import { friendly } from "./ui.js";
import { NOTE_MAX } from "./game.js";

const editors = new Set();

// Warn before leaving the page with a note that isn't saved yet.
window.addEventListener("beforeunload", (event) => {
  if ([...editors].some((editor) => editor.unsaved())) event.preventDefault();
});

// save(text) must resolve only once the database has accepted the note.
export function noteEditor(el, { id, value = "", save }) {
  el.innerHTML = `
    <div class="field">
      <label for="${id}">Event note <span class="hint">only you can see this, not the teams</span></label>
      <textarea id="${id}" class="note" rows="6" maxlength="${NOTE_MAX}" placeholder="Client, venue, audience, who was in which team, what came up…"></textarea>
    </div>
    <div class="note-actions">
      <button class="small" type="button">Save note</button>
      <span class="small muted" role="status"></span>
    </div>`;
  const box = el.querySelector("textarea");
  const button = el.querySelector("button");
  const status = el.querySelector("[role=status]");
  let saved = value ?? "";
  let saving = false;
  let conflict = false; // changed on another device while there are unsaved changes here
  box.value = saved;

  const dirty = () => box.value !== saved;
  const refresh = (message) => {
    button.disabled = saving || !dirty();
    status.textContent = message ?? (saving ? "Saving…"
      : dirty() ? (conflict ? "Changed on another device. Saving replaces that version." : "Not saved yet")
      : "");
  };

  async function store() {
    if (saving || !dirty()) return;
    const text = box.value;
    saving = true;
    refresh();
    let problem = null;
    try {
      await save(text);
      saved = text;
      conflict = false;
    } catch (error) {
      console.error(error);
      problem = friendly(error);
    }
    saving = false;
    refresh(problem ?? (dirty() ? undefined : "✓ Saved"));
  }

  box.addEventListener("input", () => refresh());
  box.addEventListener("change", () => { if (!conflict) store(); });
  button.addEventListener("click", store);

  const editor = {
    unsaved: () => saving || dirty(),
    // A newer version from the database. Never replaces text that is being typed here.
    update(next) {
      const text = next ?? "";
      if (saving || text === saved) return;
      const keep = dirty();
      saved = text;
      if (!keep) box.value = text;
      conflict = dirty();
      refresh();
    }
  };
  editors.add(editor);
  refresh();
  return editor;
}
