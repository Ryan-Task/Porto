"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import DroneWarGame from "./DroneWarGame";
import type { DroneWarScore } from "./DroneWarGame";

const MAX_COMMENTS = 30;

export type PortfolioComment = {
  id: string;
  display_name: string;
  content: string;
  created_at: string;
};

type CommunityCornerProps = {
  loadComments: () => Promise<PortfolioComment[]>;
  postComment: (
    displayName: string,
    content: string,
  ) => Promise<PortfolioComment>;
  loadScores: () => Promise<DroneWarScore[]>;
  saveScore: (playerName: string, score: number) => Promise<DroneWarScore>;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function formatCommentDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export default function CommunityCorner({
  loadComments,
  postComment,
  loadScores,
  saveScore,
}: CommunityCornerProps) {
  const [comments, setComments] = useState<PortfolioComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsUnavailable, setCommentsUnavailable] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentStatus, setCommentStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await loadComments();
        if (active) setComments(data.slice(0, MAX_COMMENTS));
      } catch (error: unknown) {
        console.error("Could not load portfolio comments:", error);
        if (active) setCommentsUnavailable(true);
      } finally {
        if (active) setCommentsLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [loadComments]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanName = displayName.trim();
    const cleanComment = commentText.trim();
    if (!cleanName || !cleanComment) {
      setCommentStatus("Isi nama dan komentar sebelum mengirim.");
      return;
    }

    setCommentSubmitting(true);
    setCommentStatus(null);

    try {
      const savedComment = await postComment(cleanName, cleanComment);
      setComments((current) =>
        [savedComment, ...current].slice(0, MAX_COMMENTS),
      );
      setDisplayName("");
      setCommentText("");
      setCommentStatus("Komentar berhasil dikirim.");
    } catch (error: unknown) {
      console.error("Could not post portfolio comment:", error);
      setCommentStatus(
        "Komentar belum terkirim. Coba lagi beberapa saat lagi.",
      );
    } finally {
      setCommentSubmitting(false);
    }
  }

  return (
    <section className="community-section" aria-labelledby="community-title">
      <div className="content-width">
        <div className="community-section__heading">
          <div className="section-index">
            <span>06</span>
            <span>TAKE A BREAK</span>
          </div>
          <h2 id="community-title">Stay a little longer.</h2>
          <p>Defend the signal, then leave a note for the next visitor.</p>
        </div>

        <div className="community-grid">
          <DroneWarGame loadScores={loadScores} saveScore={saveScore} />

          <section className="community-panel" aria-labelledby="comments-title">
            <div className="community-panel__heading">
              <div>
                <p className="community-panel__eyebrow">GUESTBOOK</p>
                <h3 id="comments-title">Leave a comment</h3>
              </div>
              <span className="community-comments__count">
                {comments.length.toString().padStart(2, "0")}
              </span>
            </div>

            <form className="community-comment-form" onSubmit={submitComment}>
              <label>
                <span>Your name</span>
                <input
                  autoComplete="name"
                  maxLength={32}
                  required
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                />
              </label>
              <label>
                <span>Your comment</span>
                <textarea
                  maxLength={500}
                  required
                  rows={2}
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                />
              </label>
              <div className="community-comment-form__footer">
                <p className="community-comment-form__status" role="status">
                  {commentStatus ?? `${commentText.length}/500`}
                </p>
                <button
                  className="community-button"
                  type="submit"
                  disabled={commentSubmitting || commentsUnavailable}
                >
                  {commentSubmitting ? "Sending…" : "Post comment"}
                </button>
              </div>
            </form>

            <div className="community-comments" aria-live="polite">
              {commentsLoading ? (
                <p className="community-comments__empty">Loading comments…</p>
              ) : commentsUnavailable ? (
                <p className="community-comments__empty">
                  Comments are unavailable right now. Please try again later.
                </p>
              ) : comments.length === 0 ? (
                <p className="community-comments__empty">
                  No comments yet. Be the first to leave a note.
                </p>
              ) : (
                comments.map((comment) => (
                  <article className="community-comment" key={comment.id}>
                    <span
                      className="community-comment__avatar"
                      aria-hidden="true"
                    >
                      {getInitials(comment.display_name)}
                    </span>
                    <div className="community-comment__body">
                      <div className="community-comment__meta">
                        <strong>{comment.display_name}</strong>
                        <time dateTime={comment.created_at}>
                          {formatCommentDate(comment.created_at)}
                        </time>
                      </div>
                      <p>{comment.content}</p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
