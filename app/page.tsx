"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import MonSprite from "@/components/MonSprite";

type Mon = {
  id: string;
  slot: number;
  isFused: boolean;
  headId: number;
  bodyId: number | null;
  variant: string | null;
  nickname: string;
  level: number;
  status: string; // alive | fainted | boxed
  sprites: string[];
  dexUrl: string;
};

type Player = { id: string; displayName: string; isMe: boolean; mons: Mon[] };
type Link = {
  id: string;
  monAId: string;
  monBId: string;
  sharedName: string;
  status: string; // alive | dead
};
type Data = { me: string | null; players: Player[]; links: Link[] };

type Picker =
  | { mode: "idle" }
  | { mode: "create"; a?: string; b?: string }
  | { mode: "reassign"; linkId: string; side: "A" | "B"; ownerId: string };

export default function Home() {
  const [data, setData] = useState<Data | null>(null);
  const [picker, setPicker] = useState<Picker>({ mode: "idle" });
  const [linkName, setLinkName] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/parties", { cache: "no-store" });
    setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const monById = useMemo(() => {
    const map = new Map<string, { mon: Mon; player: Player }>();
    data?.players.forEach((p) => p.mons.forEach((m) => map.set(m.id, { mon: m, player: p })));
    return map;
  }, [data]);

  const linkOfMon = useMemo(() => {
    const map = new Map<string, Link>();
    data?.links.forEach((l) => {
      map.set(l.monAId, l);
      map.set(l.monBId, l);
    });
    return map;
  }, [data]);

  const loggedIn = Boolean(data?.me);

  async function api(url: string, method: string, body?: unknown) {
    setErr(null);
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(json.error || "Something went wrong");
      return null;
    }
    await load();
    return json;
  }

  // --- mon click handling depending on picker mode ---
  function onMonClick(mon: Mon, player: Player) {
    if (!loggedIn) return;
    if (picker.mode === "create") {
      const slot = player.id === data!.players[0].id ? "a" : "b";
      setPicker({ ...picker, [slot]: mon.id });
    } else if (picker.mode === "reassign") {
      if (player.id !== picker.ownerId) {
        setErr("Pick a mon from the same player as the side you're reassigning.");
        return;
      }
      const field = picker.side === "A" ? "monAId" : "monBId";
      api(`/api/links/${picker.linkId}`, "PATCH", { [field]: mon.id }).then(() =>
        setPicker({ mode: "idle" }),
      );
    }
  }

  async function createLink() {
    if (picker.mode !== "create" || !picker.a || !picker.b) return;
    const r = await api("/api/links", "POST", {
      monAId: picker.a,
      monBId: picker.b,
      sharedName: linkName || "Linked pair",
    });
    if (r) {
      setPicker({ mode: "idle" });
      setLinkName("");
    }
  }

  if (!data) return <div className="p-8 text-[var(--muted)]">Loading…</div>;

  const [p1, p2] = data.players.length >= 2 ? data.players : [data.players[0], undefined];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Header me={data.me} onAuthChange={load} />

      {err && (
        <div className="mb-4 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2 text-sm text-[var(--danger)]">
          {err}
        </div>
      )}

      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {loggedIn ? (
          picker.mode === "create" ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--panel)] px-3 py-2">
              <span className="text-sm text-[var(--muted)]">
                Pick one mon per side {picker.a ? "✓" : "·"}
                {picker.b ? "✓" : "·"}
              </span>
              <input
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder="Shared name"
                className="rounded-md bg-[var(--panel-2)] px-2 py-1 text-sm outline-none"
              />
              <button
                disabled={!picker.a || !picker.b}
                onClick={createLink}
                className="rounded-md bg-[var(--accent)] px-3 py-1 text-sm font-medium disabled:opacity-40"
              >
                Create link
              </button>
              <button
                onClick={() => setPicker({ mode: "idle" })}
                className="rounded-md bg-[var(--panel-2)] px-3 py-1 text-sm"
              >
                Cancel
              </button>
            </div>
          ) : picker.mode === "reassign" ? (
            <div className="flex items-center gap-2 rounded-xl bg-[var(--panel)] px-3 py-2 text-sm">
              <span className="text-[var(--muted)]">
                Click a mon to reassign side {picker.side}
              </span>
              <button
                onClick={() => setPicker({ mode: "idle" })}
                className="rounded-md bg-[var(--panel-2)] px-3 py-1"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setPicker({ mode: "create" })}
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium"
            >
              + New soul-link
            </button>
          )
        ) : (
          <span className="text-sm text-[var(--muted)]">Log in to create and edit links.</span>
        )}
      </div>

      {/* Parties side by side */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[p1, p2].map((player, idx) =>
          player ? (
            <PartyColumn
              key={player.id}
              player={player}
              picker={picker}
              linkOfMon={linkOfMon}
              monById={monById}
              loggedIn={loggedIn}
              onMonClick={onMonClick}
            />
          ) : (
            <div
              key={idx}
              className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-[var(--muted)]"
            >
              Waiting for a second player to sync…
            </div>
          ),
        )}
      </div>

      {/* Links + graveyard */}
      <LinksPanel
        links={data.links}
        monById={monById}
        loggedIn={loggedIn}
        onReassign={(linkId, side, ownerId) =>
          setPicker({ mode: "reassign", linkId, side, ownerId })
        }
        api={api}
      />
    </main>
  );
}

function Header({ me, onAuthChange }: { me: string | null; onAuthChange: () => void }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [busy, setBusy] = useState(false);

  async function login() {
    setBusy(true);
    await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: u, password: p }),
    });
    setBusy(false);
    setU("");
    setP("");
    onAuthChange();
  }
  async function logout() {
    await fetch("/api/login", { method: "DELETE" });
    onAuthChange();
  }

  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight">
          IF2 Soul-Link <span className="text-[var(--accent-2)]">Tracker</span>
        </h1>
        <p className="text-xs text-[var(--muted)]">Infinite Fusion 2: Hoenn · shared nuzlocke</p>
      </div>
      {me ? (
        <button onClick={logout} className="rounded-md bg-[var(--panel-2)] px-3 py-1.5 text-sm">
          Log out
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <input
            value={u}
            onChange={(e) => setU(e.target.value)}
            placeholder="username"
            className="w-28 rounded-md bg-[var(--panel-2)] px-2 py-1 text-sm outline-none"
          />
          <input
            value={p}
            onChange={(e) => setP(e.target.value)}
            type="password"
            placeholder="password"
            className="w-28 rounded-md bg-[var(--panel-2)] px-2 py-1 text-sm outline-none"
          />
          <button
            onClick={login}
            disabled={busy}
            className="rounded-md bg-[var(--accent)] px-3 py-1 text-sm font-medium disabled:opacity-40"
          >
            Log in
          </button>
        </div>
      )}
    </header>
  );
}

function PartyColumn({
  player,
  picker,
  linkOfMon,
  loggedIn,
  onMonClick,
}: {
  player: Player;
  picker: Picker;
  linkOfMon: Map<string, Link>;
  monById: Map<string, { mon: Mon; player: Player }>;
  loggedIn: boolean;
  onMonClick: (m: Mon, p: Player) => void;
}) {
  const active = player.mons.filter((m) => m.status !== "boxed");
  const boxed = player.mons.filter((m) => m.status === "boxed");

  const selected = (id: string) =>
    picker.mode === "create" && (picker.a === id || picker.b === id);

  return (
    <section className="rounded-2xl bg-[var(--panel)] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">
          {player.displayName}
          {player.isMe && <span className="ml-2 text-xs text-[var(--accent-2)]">you</span>}
        </h2>
        <span className="text-xs text-[var(--muted)]">{active.length}/6</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {active.map((m) => {
          const link = linkOfMon.get(m.id);
          // Only mons that are valid picks for the current mode are clickable.
          const clickable =
            loggedIn &&
            (picker.mode === "create" ||
              (picker.mode === "reassign" && player.id === picker.ownerId));
          const isSel = selected(m.id);
          return (
            <button
              key={m.id}
              onClick={() => onMonClick(m, player)}
              disabled={!clickable}
              className={`relative flex items-center gap-3 rounded-xl p-2 text-left transition active:scale-[0.97] ${
                isSel
                  ? "bg-[var(--accent)]/25 ring-2 ring-[var(--accent)]"
                  : "bg-[var(--panel-2)]"
              } ${
                clickable
                  ? "cursor-pointer ring-1 ring-white/10 hover:bg-white/10 hover:ring-[var(--accent)]/60"
                  : "cursor-default"
              } ${m.status === "fainted" ? "opacity-50 grayscale" : ""}`}
            >
              {isSel && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-bold text-white shadow">
                  ✓
                </span>
              )}
              <MonSprite sprites={m.sprites} alt={m.nickname} size={72} />
              <div className="min-w-0">
                <div className="truncate font-medium">{m.nickname}</div>
                <div className="text-xs text-[var(--muted)]">
                  Lv {m.level} · {m.isFused ? `${m.headId}.${m.bodyId}` : `#${m.headId}`}
                </div>
                {link && (
                  <div className="mt-0.5 truncate text-xs text-[var(--accent-2)]">
                    🔗 {link.sharedName}
                    {link.status === "dead" && " · ☠"}
                  </div>
                )}
                {m.status === "fainted" && (
                  <div className="text-xs text-[var(--danger)]">fainted</div>
                )}
              </div>
            </button>
          );
        })}
        {active.length === 0 && (
          <p className="col-span-2 py-6 text-center text-sm text-[var(--muted)]">
            No party synced yet.
          </p>
        )}
      </div>

      {boxed.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-[var(--muted)]">
            Boxed / swapped out ({boxed.length})
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {boxed.map((m) => (
              <button
                key={m.id}
                onClick={() => onMonClick(m, player)}
                disabled={!(loggedIn && picker.mode !== "idle")}
                className="flex items-center gap-2 rounded-lg bg-black/20 p-1.5 text-xs transition hover:bg-white/10 active:scale-95 disabled:cursor-default disabled:hover:bg-black/20"
                title={m.nickname}
              >
                <MonSprite sprites={m.sprites} alt={m.nickname} size={40} />
                <span className="max-w-[8rem] truncate">{m.nickname}</span>
              </button>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

// Shared style for the small action buttons (clear hover + pressed feedback).
const ACTION_BTN =
  "rounded bg-white/10 px-2 py-1 transition hover:bg-white/20 active:scale-95 active:bg-white/30";

function LinkRow({
  l,
  monById,
  loggedIn,
  onReassign,
  api,
}: {
  l: Link;
  monById: Map<string, { mon: Mon; player: Player }>;
  loggedIn: boolean;
  onReassign: (linkId: string, side: "A" | "B", ownerId: string) => void;
  api: (url: string, method: string, body?: unknown) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(l.sharedName);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const a = monById.get(l.monAId);
  const b = monById.get(l.monBId);

  async function saveName() {
    const name = draft.trim();
    if (name) await api(`/api/links/${l.id}`, "PATCH", { sharedName: name });
    setEditing(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--panel-2)] px-3 py-2">
      {editing ? (
        <div className="flex items-center gap-2">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveName();
              if (e.key === "Escape") setEditing(false);
            }}
            className="rounded-md bg-[var(--bg)] px-2 py-1 text-sm outline-none ring-1 ring-[var(--accent)]/60"
          />
          <button onClick={saveName} className="rounded bg-[var(--accent)] px-2 py-1 text-xs font-medium">
            Save
          </button>
          <button
            onClick={() => {
              setDraft(l.sharedName);
              setEditing(false);
            }}
            className={`text-xs ${ACTION_BTN}`}
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <span className="font-medium">{l.sharedName}</span>
          <span className="text-sm text-[var(--muted)]">
            {a ? `${a.player.displayName}: ${a.mon.nickname}` : "?"} ⟷{" "}
            {b ? `${b.player.displayName}: ${b.mon.nickname}` : "?"}
          </span>
          {l.status === "dead" && <span className="text-sm text-[var(--danger)]">☠ dead</span>}
        </>
      )}

      {loggedIn && !editing && (
        <div className="ml-auto flex flex-wrap gap-1.5 text-xs">
          {a && (
            <button onClick={() => onReassign(l.id, "A", a.player.id)} className={ACTION_BTN}>
              Reassign {a.player.displayName}
            </button>
          )}
          {b && (
            <button onClick={() => onReassign(l.id, "B", b.player.id)} className={ACTION_BTN}>
              Reassign {b.player.displayName}
            </button>
          )}
          <button
            onClick={() =>
              api(`/api/links/${l.id}`, "PATCH", {
                status: l.status === "dead" ? "alive" : "dead",
              })
            }
            className={ACTION_BTN}
          >
            {l.status === "dead" ? "Revive" : "Mark dead"}
          </button>
          <button
            onClick={() => {
              setDraft(l.sharedName);
              setEditing(true);
            }}
            className={ACTION_BTN}
          >
            Rename
          </button>
          {confirmDelete ? (
            <>
              <button
                onClick={() => api(`/api/links/${l.id}`, "DELETE")}
                className="rounded bg-[var(--danger)] px-2 py-1 font-medium text-white transition active:scale-95"
              >
                Confirm unlink?
              </button>
              <button onClick={() => setConfirmDelete(false)} className={ACTION_BTN}>
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="rounded bg-[var(--danger)]/20 px-2 py-1 text-[var(--danger)] transition hover:bg-[var(--danger)]/35 active:scale-95"
            >
              Unlink
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function LinksPanel({
  links,
  monById,
  loggedIn,
  onReassign,
  api,
}: {
  links: Link[];
  monById: Map<string, { mon: Mon; player: Player }>;
  loggedIn: boolean;
  onReassign: (linkId: string, side: "A" | "B", ownerId: string) => void;
  api: (url: string, method: string, body?: unknown) => Promise<unknown>;
}) {
  const alive = links.filter((l) => l.status !== "dead");
  const dead = links.filter((l) => l.status === "dead");
  const rowProps = { monById, loggedIn, onReassign, api };

  return (
    <section className="mt-6">
      <h2 className="mb-2 font-semibold">Soul-links</h2>
      <div className="space-y-2">
        {alive.length === 0 && <p className="text-sm text-[var(--muted)]">No links yet.</p>}
        {alive.map((l) => (
          <LinkRow key={l.id} l={l} {...rowProps} />
        ))}
      </div>

      {dead.length > 0 && (
        <>
          <h3 className="mb-2 mt-6 font-semibold text-[var(--danger)]">⚰ Graveyard</h3>
          <div className="space-y-2 opacity-70">
            {dead.map((l) => (
              <LinkRow key={l.id} l={l} {...rowProps} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
