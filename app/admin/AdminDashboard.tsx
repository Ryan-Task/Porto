"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";

type PortfolioKind = "project" | "certificate" | "award";
type PortfolioItem = {
  id: string;
  slug: string;
  kind: PortfolioKind;
  title: string;
  category: string;
  description: string;
  image_url: string | null;
  image_variant: "mobile" | null;
  stack: string | null;
  sort_order: number;
  is_published: boolean;
};
type Comment = {
  id: string;
  display_name: string;
  content: string;
  created_at: string;
  is_visible: boolean;
};
type Draft = {
  kind: PortfolioKind;
  title: string;
  category: string;
  description: string;
  image_url: string;
  image_variant: "" | "mobile";
  stack: string;
  sort_order: string;
  is_published: boolean;
};

const emptyDraft: Draft = {
  kind: "project",
  title: "",
  category: "",
  description: "",
  image_url: "",
  image_variant: "",
  stack: "",
  sort_order: "0",
  is_published: true,
};

const portfolioKinds: { value: PortfolioKind; label: string }[] = [
  { value: "project", label: "Project" },
  { value: "certificate", label: "Certificate" },
  { value: "award", label: "Award" },
];

function makeSlug(title: string) {
  const slug = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || `portfolio-${crypto.randomUUID()}`;
}

function isAllowedImageUrl(value: string) {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [dashboardNotice, setDashboardNotice] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!supabase) return;
    const [itemResult, commentResult] = await Promise.all([
      supabase
        .from("portfolio_items")
        .select(
          "id, slug, kind, title, category, description, image_url, image_variant, stack, sort_order, is_published",
        )
        .order("kind", { ascending: true })
        .order("sort_order", { ascending: true }),
      supabase
        .from("portfolio_comments")
        .select("id, display_name, content, created_at, is_visible")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    if (itemResult.error || commentResult.error) {
      const error = itemResult.error ?? commentResult.error;
      console.error("Could not load the admin dashboard:", error);
      setDashboardError(
        "Could not load dashboard data. Check that the admin migration has been applied.",
      );
    } else {
      setDashboardError(null);
      setItems((itemResult.data ?? []) as PortfolioItem[]);
      setComments((commentResult.data ?? []) as Comment[]);
    }
    setLoading(false);
  }, []);

  const verifyAdmin = useCallback(async (currentUser: User) => {
    if (!supabase) return false;
    const { data, error } = await supabase
      .from("portfolio_admins")
      .select("user_id")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    if (error) {
      console.error("Could not verify portfolio admin access:", error);
      setAuthError(
        "Admin access is not configured yet. Apply the admin migration and run the admin seeder.",
      );
      return false;
    }
    setAuthError(
      data
        ? null
        : "This account is not authorized to manage the portfolio.",
    );
    return Boolean(data);
  }, []);

  async function requestEmailCode(accessToken: string) {
    setLoading(true);
    setAuthError(null);
    try {
      const response = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "send" }),
      });
      const result = (await response.json()) as {
        challengeId?: string;
        error?: string;
      };
      if (!response.ok || !result.challengeId) {
        throw new Error(result.error ?? "Could not send the verification code.");
      }
      setChallengeId(result.challengeId);
      setVerificationCode("");
      setNeedsVerification(true);
    } catch (error: unknown) {
      console.error("Could not request admin verification:", error);
      setAuthError(errorMessage(error));
      setNeedsVerification(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let active = true;
    async function checkSession(authClient: NonNullable<typeof supabase>) {
      const { data, error } = await authClient.auth.getUser();
      if (!active) return;
      if (error || !data.user) {
        setCheckingSession(false);
        return;
      }
      setUser(data.user);
      const hasAdminAccess = await verifyAdmin(data.user);
      if (!hasAdminAccess) {
        await authClient.auth.signOut();
        if (active) {
          setCheckingSession(false);
          setNeedsVerification(false);
        }
        return;
      }

      const { data: sessionData } = await authClient.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        if (active) setCheckingSession(false);
        return;
      }

      try {
        const response = await fetch("/api/admin/mfa", {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
        const result = (await response.json()) as {
          verified?: boolean;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error ?? "Could not check email verification.");
        }
        if (result.verified) {
          await loadDashboard();
          if (active) setAuthorized(true);
        } else if (active) {
          setNeedsVerification(true);
        }
      } catch (error: unknown) {
        console.error("Could not restore admin verification:", error);
        if (active) {
          setNeedsVerification(true);
          setAuthError(errorMessage(error));
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    void checkSession(client);

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
        setAuthorized(false);
        setNeedsVerification(false);
        setChallengeId(null);
        setVerificationCode("");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadDashboard, verifyAdmin]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data.user || !data.session) {
        setAuthError("Sign in failed. Check your credentials and try again.");
        return;
      }
      setUser(data.user);
      const hasAdminAccess = await verifyAdmin(data.user);
      if (!hasAdminAccess) {
        await supabase.auth.signOut();
        setUser(null);
        return;
      }
      setNeedsVerification(true);
      await requestEmailCode(data.session.access_token);
      setPassword("");
    } catch (error: unknown) {
      console.error("Could not sign in to admin:", error);
      setAuthError("Sign in failed. Check your credentials and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyEmailCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !challengeId) return;
    setLoading(true);
    setAuthError(null);
    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) {
        throw new Error("Your sign-in expired. Sign in again.");
      }
      const response = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "verify",
          challengeId,
          code: verificationCode,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "The code could not be verified.");
      }
      setNeedsVerification(false);
      setAuthorized(true);
      setChallengeId(null);
      setVerificationCode("");
      await loadDashboard();
    } catch (error: unknown) {
      console.error("Could not verify admin email code:", error);
      setAuthError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function resendEmailCode() {
    if (!supabase) return;
    const { data, error } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;
    if (error || !accessToken) {
      setAuthError("Your sign-in expired. Sign in again.");
      return;
    }
    await requestEmailCode(accessToken);
  }

  async function logout() {
    if (!supabase) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (accessToken) {
      try {
        const response = await fetch("/api/admin/mfa", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) {
          console.error("Could not revoke the server-side admin MFA session.");
        }
      } catch (error: unknown) {
        console.error("Could not revoke the server-side admin MFA session:", error);
      }
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Could not sign out:", error);
      setAuthError("Could not sign out. Please try again.");
      return;
    }
    setUser(null);
    setAuthorized(false);
    setNeedsVerification(false);
    setChallengeId(null);
    setVerificationCode("");
    setItems([]);
    setComments([]);
  }

  function editItem(item: PortfolioItem) {
    setEditingId(item.id);
    setImageFile(null);
    setDraft({
      kind: item.kind,
      title: item.title,
      category: item.category,
      description: item.description,
      image_url: item.image_url ?? "",
      image_variant: item.image_variant ?? "",
      stack: item.stack ?? "",
      sort_order: String(item.sort_order),
      is_published: item.is_published,
    });
    setDashboardNotice(null);
  }

  function resetDraft() {
    setEditingId(null);
    setImageFile(null);
    setDraft(emptyDraft);
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !authorized) return;
    setLoading(true);
    setDashboardError(null);
    setDashboardNotice(null);
    let uploadedPath: string | null = null;
    let imageUrl = draft.image_url.trim();

    try {
      if (imageFile) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedTypes.includes(imageFile.type) || imageFile.size > 5 * 1024 * 1024) {
          throw new Error("Choose a JPEG, PNG, or WebP image no larger than 5 MB.");
        }
        const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        uploadedPath = `${draft.kind}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("portfolio-media")
          .upload(uploadedPath, imageFile, {
            contentType: imageFile.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;
        imageUrl = supabase.storage
          .from("portfolio-media")
          .getPublicUrl(uploadedPath).data.publicUrl;
      }
      if (!isAllowedImageUrl(imageUrl)) {
        throw new Error("Image URLs must be site-relative paths or HTTPS URLs.");
      }

      const values = {
        slug: makeSlug(draft.title),
        kind: draft.kind,
        title: draft.title.trim(),
        category: draft.category.trim(),
        description: draft.description.trim(),
        image_url: imageUrl || null,
        image_variant:
          draft.kind === "project" ? draft.image_variant || null : null,
        stack: draft.stack.trim() || null,
        sort_order: Number(draft.sort_order),
        is_published: draft.is_published,
        updated_at: new Date().toISOString(),
      };
      const result = editingId
        ? await supabase
            .from("portfolio_items")
            .update(values)
            .eq("id", editingId)
            .select("id")
            .single()
        : await supabase.from("portfolio_items").insert(values).select("id").single();

      if (result.error) throw result.error;
      setDashboardNotice(editingId ? "Portfolio item updated." : "Portfolio item added.");
      resetDraft();
      await loadDashboard();
    } catch (error: unknown) {
      console.error("Could not save portfolio item:", error);
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("portfolio-media")
          .remove([uploadedPath]);
        if (cleanupError) console.error("Could not clean up uploaded media:", cleanupError);
      }
      setDashboardError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function deleteItem(item: PortfolioItem) {
    if (!supabase || !authorized || !window.confirm(`Delete "${item.title}"?`)) return;
    setLoading(true);
    const { error } = await supabase
      .from("portfolio_items")
      .delete()
      .eq("id", item.id);
    if (error) {
      console.error("Could not delete portfolio item:", error);
      setDashboardError("Could not delete this portfolio item.");
    } else {
      setDashboardNotice("Portfolio item deleted.");
      if (editingId === item.id) resetDraft();
      await loadDashboard();
    }
    setLoading(false);
  }

  async function setCommentVisibility(comment: Comment, isVisible: boolean) {
    if (!supabase || !authorized) return;
    const { error } = await supabase
      .from("portfolio_comments")
      .update({ is_visible: isVisible })
      .eq("id", comment.id);
    if (error) {
      console.error("Could not update comment visibility:", error);
      setDashboardError("Could not update this comment.");
      return;
    }
    setComments((current) =>
      current.map((item) =>
        item.id === comment.id ? { ...item, is_visible: isVisible } : item,
      ),
    );
  }

  async function deleteComment(comment: Comment) {
    if (!supabase || !authorized || !window.confirm("Delete this comment permanently?")) return;
    const { error } = await supabase
      .from("portfolio_comments")
      .delete()
      .eq("id", comment.id);
    if (error) {
      console.error("Could not delete comment:", error);
      setDashboardError("Could not delete this comment.");
      return;
    }
    setComments((current) => current.filter((item) => item.id !== comment.id));
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-page">
        <section className="admin-auth">
          <Link className="admin-brand" href="/">ATN / RYAN</Link>
          <h1>Admin setup required</h1>
          <p>
            Configure the public Supabase URL and publishable key in the
            deployment environment before using the dashboard.
          </p>
        </section>
      </main>
    );
  }

  if (checkingSession) {
    return <main className="admin-page"><p className="admin-loading">Checking session…</p></main>;
  }

  if (needsVerification && !authorized) {
    return (
      <main className="admin-page">
        <form className="admin-auth" onSubmit={verifyEmailCode}>
          <Link className="admin-brand" href="/">ATN / RYAN</Link>
          <p className="admin-eyebrow">TWO STEP VERIFICATION</p>
          <h1>Check your email</h1>
          <p>
            Enter the six digit code sent to {user?.email ?? "the admin email"}.
            The code expires in five minutes.
          </p>
          <label>
            <span>Email verification code</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={verificationCode}
              onChange={(event) =>
                setVerificationCode(
                  event.target.value.replace(/\D/g, "").slice(0, 6),
                )
              }
            />
          </label>
          {authError && <p className="admin-error" role="alert">{authError}</p>}
          <button className="admin-button" type="submit" disabled={loading || !challengeId}>
            {loading ? "Verifying…" : "Verify code"}
          </button>
          <button
            className="admin-button admin-button--quiet"
            type="button"
            onClick={resendEmailCode}
            disabled={loading}
          >
            {challengeId ? "Send a new code" : "Send verification code"}
          </button>
          <button className="admin-back-link" type="button" onClick={logout}>
            Cancel and sign out
          </button>
        </form>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="admin-page">
        <form className="admin-auth" onSubmit={login}>
          <Link className="admin-brand" href="/">ATN / RYAN</Link>
          <p className="admin-eyebrow">PRIVATE AREA</p>
          <h1>Portfolio admin</h1>
          <p>Sign in with the administrator account to manage this portfolio.</p>
          <label>
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {authError && <p className="admin-error" role="alert">{authError}</p>}
          <button className="admin-button" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
          <Link className="admin-back-link" href="/">Back to portfolio</Link>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page admin-page--dashboard">
      <header className="admin-header">
        <Link className="admin-brand" href="/">ATN / RYAN</Link>
        <div>
          <span>{user?.email}</span>
          <button className="admin-button admin-button--quiet" type="button" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
      <div className="admin-content">
        <div className="admin-title">
          <p className="admin-eyebrow">PORTFOLIO CONTROL</p>
          <h1>Dashboard</h1>
          <p>Manage published work and moderate visitor comments.</p>
        </div>
        {dashboardError && <p className="admin-error" role="alert">{dashboardError}</p>}
        {dashboardNotice && <p className="admin-notice" role="status">{dashboardNotice}</p>}

        <section className="admin-section" aria-labelledby="admin-portfolio-title">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">PROJECTS / CERTIFICATES / AWARDS</p>
              <h2 id="admin-portfolio-title">Portfolio content</h2>
            </div>
            {editingId && (
              <button className="admin-button admin-button--quiet" type="button" onClick={resetDraft}>
                Cancel edit
              </button>
            )}
          </div>
          <form className="admin-form" onSubmit={saveItem}>
            <label>
              <span>Content type</span>
              <select
                value={draft.kind}
                onChange={(event) => setDraft({ ...draft, kind: event.target.value as PortfolioKind })}
              >
                {portfolioKinds.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
              </select>
            </label>
            <label>
              <span>Title</span>
              <input required minLength={1} maxLength={120} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </label>
            <label>
              <span>Category</span>
              <input required minLength={1} maxLength={100} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} />
            </label>
            <label className="admin-form__wide">
              <span>Description</span>
              <textarea required minLength={1} maxLength={2000} rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
            </label>
            <label className="admin-form__wide">
              <span>Image URL (optional)</span>
              <input type="text" maxLength={2048} value={draft.image_url} onChange={(event) => setDraft({ ...draft, image_url: event.target.value })} placeholder="/image.png or https://…" />
            </label>
            <label>
              <span>Or upload an image (JPEG, PNG, WebP, max 5 MB)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] ?? null)} />
            </label>
            <label>
              <span>Display order</span>
              <input type="number" min={0} max={10000} step={1} value={draft.sort_order} onChange={(event) => setDraft({ ...draft, sort_order: event.target.value })} />
            </label>
            {draft.kind === "project" && (
              <label>
                <span>Image layout</span>
                <select value={draft.image_variant} onChange={(event) => setDraft({ ...draft, image_variant: event.target.value as Draft["image_variant"] })}>
                  <option value="">Landscape</option>
                  <option value="mobile">Mobile screenshot</option>
                </select>
              </label>
            )}
            <label className="admin-form__wide">
              <span>Technologies / notes (optional)</span>
              <input maxLength={200} value={draft.stack} onChange={(event) => setDraft({ ...draft, stack: event.target.value })} />
            </label>
            <label className="admin-checkbox">
              <input type="checkbox" checked={draft.is_published} onChange={(event) => setDraft({ ...draft, is_published: event.target.checked })} />
              <span>Published on portfolio</span>
            </label>
            <div className="admin-form__actions admin-form__wide">
              <button className="admin-button" type="submit" disabled={loading}>
                {loading ? "Saving…" : editingId ? "Save changes" : "Add portfolio item"}
              </button>
            </div>
          </form>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Type</th><th>Title</th><th>Visibility</th><th>Actions</th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.kind}</td>
                    <td>{item.title}</td>
                    <td>{item.is_published ? "Published" : "Draft"}</td>
                    <td className="admin-table__actions">
                      <button className="admin-text-button" type="button" onClick={() => editItem(item)}>Edit</button>
                      <button className="admin-text-button admin-text-button--danger" type="button" onClick={() => void deleteItem(item)}>Delete</button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={4}>No portfolio items loaded.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-section" aria-labelledby="admin-comments-title">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">COMMUNITY</p>
              <h2 id="admin-comments-title">Comments ({comments.length})</h2>
            </div>
            <button className="admin-button admin-button--quiet" type="button" onClick={() => void loadDashboard()} disabled={loading}>
              Refresh
            </button>
          </div>
          <div className="admin-comments">
            {comments.map((comment) => (
              <article className="admin-comment" key={comment.id}>
                <div className="admin-comment__body">
                  <div><strong>{comment.display_name}</strong><time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleString()}</time></div>
                  <p>{comment.content}</p>
                  <span className={comment.is_visible ? "admin-comment__visible" : "admin-comment__hidden"}>
                    {comment.is_visible ? "Visible" : "Hidden"}
                  </span>
                </div>
                <div className="admin-comment__actions">
                  <button className="admin-text-button" type="button" onClick={() => void setCommentVisibility(comment, !comment.is_visible)}>
                    {comment.is_visible ? "Hide" : "Show"}
                  </button>
                  <button className="admin-text-button admin-text-button--danger" type="button" onClick={() => void deleteComment(comment)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
            {comments.length === 0 && <p className="admin-empty">No comments to moderate.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
