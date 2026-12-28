"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createClient } from "@supabase/supabase-js";
import WorkshopDecorations from "../components/WorkshopDecorations";
import PortfolioFolders from "../components/PortfolioFolders";
import type { PortfolioFile } from "../components/PortfolioFolders";
import InteractiveIdCard from "../components/InteractiveIdCard";
import AboutPortrait from "../components/AboutPortrait";
import IntroLoader from "../components/IntroLoader";
import SocialLinks from "../components/SocialLinks";
import CommunityCorner from "../components/CommunityCorner";
import type { PortfolioComment } from "../components/CommunityCorner";
import type { DroneWarScore } from "../components/DroneWarGame";
import { supabase as communitySupabase } from "../lib/supabase";

function renderHeroWords(phrase: string, startIndex: number) {
  let letterIndex = startIndex;

  return phrase.split(" ").map((word, wordIndex) => (
    <Fragment key={`${startIndex}-${wordIndex}`}>
      {wordIndex > 0 && " "}
      <span className="hero-title__word">
        {Array.from(word).map((letter) => {
          const index = letterIndex;
          letterIndex += 1;

          return (
            <span
              className="hero-title__letter"
              key={index}
              style={
                {
                  "--letter-index": index,
                  "--letter-x": `${((index * 19) % 91) - 45}px`,
                  "--letter-y": `${((index * 31) % 81) - 40}px`,
                  "--letter-rotation": `${((index * 13) % 45) - 22}deg`,
                } as CSSProperties
              }
            >
              {letter}
            </span>
          );
        })}
      </span>
    </Fragment>
  ));
}

const supabase = createClient(
  "https://dydbrokaasnezuvebpnr.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhbGciOiJIUzI1NiIsInJlZiI6ImR5ZGJyb2thYXNuZXp1dmVicG5yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3NTg3MTYsImV4cCI6MjA4MDMzNDcxNn0.qIDi0-RHbIRq8mvuXzBLIn-XpXkjsEv3ikMOmKWEOj0"
);

async function loadPortfolioComments(): Promise<PortfolioComment[]> {
  if (!communitySupabase) throw new Error("Community features are not configured.");
  const { data, error } = await communitySupabase
    .from("portfolio_comments")
    .select("id, display_name, content, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) throw error;
  return data ?? [];
}

async function postPortfolioComment(
  displayName: string,
  content: string,
): Promise<PortfolioComment> {
  if (!communitySupabase) throw new Error("Community features are not configured.");
  const { data, error } = await communitySupabase
    .from("portfolio_comments")
    .insert({ display_name: displayName, content })
    .select("id, display_name, content, created_at")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The comment was not returned after saving.");
  return data;
}

async function loadDroneWarScores(): Promise<DroneWarScore[]> {
  if (!communitySupabase) throw new Error("Community features are not configured.");
  const { data, error } = await communitySupabase
    .from("drone_war_scores")
    .select("id, player_name, score, created_at")
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(5);

  if (error) throw error;
  return data ?? [];
}

async function saveDroneWarScore(
  playerName: string,
  score: number,
): Promise<DroneWarScore> {
  if (!communitySupabase) throw new Error("Community features are not configured.");
  const { data, error } = await communitySupabase
    .from("drone_war_scores")
    .insert({ player_name: playerName, score })
    .select("id, player_name, score, created_at")
    .single();

  if (error) throw error;
  if (!data) throw new Error("The score was not returned after saving.");
  return data;
}

const projects = [
  {
    title: "Repair Service Platform",
    category: "WEB PLATFORM",
    image: "/project.png",
    description:
      "A repair service platform with a CMS for managing services, customers, and orders, plus printable receipts and Midtrans payments.",
    stack: "WEB DEVELOPMENT / CMS / PAYMENTS",
  },
  {
    title: "Real Time Data Experience",
    category: "INTERACTIVE PRODUCT",
    image: "/project2.png",
    description:
      "A mobile app focused on real time data visualization and clear, responsive interactions.",
    stack: "FRONTEND / DATA VISUALIZATION",
  },
  {
    title: "Smart School Platform",
    category: "AI / IOT / WEB",
    image: "/project3.png",
    description:
      "A school website combining an AI chatbot, RFID student attendance, and an integrated online library.",
    stack: "WEB DEVELOPMENT / AI / RFID",
  },
  {
    title: "Smart Car Wash Booking App",
    category: "MOBILE APP / BOOKING SYSTEM",
    image: "/smart-carwash-booking-app.jpeg",
    imageVariant: "mobile" as const,
    description:
      "A mobile car wash booking system with an admin dashboard for managing bookings and service operations.",
    stack: "MOBILE APPLICATION / SMART BOOKING / ADMIN DASHBOARD",
  },
  {
    title: "SIGAB Flood Risk Dashboard",
    category: "GIS / FLOOD RISK",
    image: "/sigab-flood-risk-dashboard.png",
    description:
      "A geographic flood information system for checking local flood risk, weather forecasts, flood history, rainfall, and early warnings down to village level.",
    stack: "GEOGRAPHIC INFORMATION / WEATHER / EARLY WARNING",
  },
];

const certificates = [
  {
    title: "Software Engineering Competency Level 1",
    category: "AMIGROUP / 2025",
    description:
      "Competency certificate in Software Engineering, awarded after the Level 1 skills assessment.",
    image: "/certificates/ami-software-engineering-level-1-2025.jpeg",
  },
  {
    title: "Software Engineering Competency",
    category: "MASPION IT / 2026",
    description:
      "Software Engineering skills competency certificate from SMK Negeri 2 Buduran and Maspion IT.",
    image: "/certificates/maspion-software-engineering-2026.jpeg",
  },
  {
    title: "Gauda Spark Digital Innovation",
    category: "PARTICIPANT / 2026",
    description:
      "Participant recognition for a digital innovation and technology solution challenge.",
    image: "/certificates/gauda-spark-digital-innovation.jpeg",
  },
  {
    title: "Logicodix 2026",
    category: "UNESA / 2026",
    description:
      "Participant certificate for Logicodix 2026, themed NextGen Digital Innovation.",
    image: "/certificates/logicodix-unesa-2026.jpeg",
  },
  {
    title: "Certified English Learner",
    category: "KARYA INSPIRASI / 2024",
    description:
      "Recognition for completing the Karya Inspirasi Indonesia English Training Program.",
    image: "/certificates/karya-inspirasi-english-training.png",
  },
  {
    title: "Proactive Robotics Industry Visit",
    category: "INDUSTRIAL VISIT / 2024",
    description:
      "Certificate of participation in an industrial visit to Proactive Robotika.",
    image: "/certificates/proactive-robotics-industrial-visit-2024.png",
  },
  {
    title: "Internship Certificate",
    category: "HEXA INTEGRA MANDIRI / 2025",
    description:
      "Completed a six month Software Engineering internship with an excellent rating.",
    image: "/certificates/hexa-integra-internship-2025.png",
  },
];

const awards = [
  {
    title: "Most Innovative Team",
    category: "JHIC / 2025",
    image: "/jhic-most-innovative-team-2025.jpeg",
    description:
      "Appreciation award for contributions and achievements as Most Innovative Team in the Jagoan Hosting Infra Competition.",
  },
];

const experience = [
  {
    role: "Web Developer, Freelance Team",
    organization: "Heptabyte",
    period: "2025 to present",
    description:
      "Building custom web solutions with a small team, from early concepts through deployment.",
  },
  {
    role: "Web Developer Intern",
    organization: "CV Hexa Integra Mandiri",
    period: "2025",
    description:
      "Contributed to internal web projects and learned professional development workflows.",
  },
];

const education = [
  {
    program: "Telecommunications Engineering",
    institution: "Politeknik Elektronika Negeri Surabaya (PENS)",
    period: "CURRENT",
    description: "Currently studying Telecommunications Engineering at PENS.",
  },
  {
    program: "Software Engineering",
    institution: "SMKN 2 Buduran Sidoarjo",
    period: "2023 to 2026",
    description:
      "Vocational study focused on software development, web programming, and databases.",
  },
  {
    program: "Junior High School",
    institution: "SMPN 2 Sidoarjo",
    period: "2020 to 2023",
    description: "",
  },
];

type PortfolioItemRow = {
  kind: "project" | "certificate" | "award";
  title: string;
  category: string;
  description: string;
  image_url: string | null;
  image_variant: "mobile" | null;
  stack: string | null;
};

export default function Home() {
  const heroRef = useRef<HTMLElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [portfolioFiles, setPortfolioFiles] = useState<{
    projects: PortfolioFile[];
    certificates: PortfolioFile[];
    awards: PortfolioFile[];
  }>({
    projects,
    certificates,
    awards,
  });

  useEffect(() => {
    const client = communitySupabase;
    if (!client) return;
    let active = true;

    async function loadPortfolioFiles(
      supabaseClient: NonNullable<typeof communitySupabase>,
    ) {
      const { data, error } = await supabaseClient
        .from("portfolio_items")
        .select(
          "kind, title, category, description, image_url, image_variant, stack",
        )
        .eq("is_published", true)
        .order("sort_order", { ascending: true });

      if (error) {
        console.error("Could not load portfolio items:", error);
        return;
      }

      if (!active || !data) return;

      const grouped: Record<PortfolioItemRow["kind"], PortfolioFile[]> = {
        project: [],
        certificate: [],
        award: [],
      };
      for (const item of data as PortfolioItemRow[]) {
        grouped[item.kind].push({
          title: item.title,
          category: item.category,
          description: item.description,
          image: item.image_url ?? undefined,
          imageVariant: item.image_variant ?? undefined,
          stack: item.stack ?? undefined,
        });
      }
      setPortfolioFiles({
        projects: grouped.project,
        certificates: grouped.certificate,
        awards: grouped.award,
      });
    }

    void loadPortfolioFiles(client);
    return () => {
      active = false;
    };
  }, []);

  async function handleContactSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") || "");
    const email = String(formData.get("email") || "");
    const message = String(formData.get("message") || "");

    try {
      const { error } = await supabase.from("contacts").insert({
        name,
        email,
        message,
        created_at: new Date().toISOString(),
      });

      if (error) throw error;

      await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });

      setStatus("Thanks, your message has been sent.");
      form.reset();
    } catch (error: unknown) {
      setStatus(
        error instanceof Error ? error.message : "Unable to send your message.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="top">
      <IntroLoader />
      <section
        ref={heroRef}
        className="hero-section"
        aria-labelledby="hero-title"
      >
        <WorkshopDecorations targetRef={heroRef} />
        <div className="hero-section__inner">
          <div className="hero-copy">
            <div className="hero-identity">
              <div className="hero-portrait">
                <Image
                  src="/profile.jpg"
                  alt="Aryanto Tri Nashrullah"
                  fill
                  sizes="96px"
                  priority
                />
              </div>
              <div>
                <p className="eyebrow">ARYANTO TRI NASHRULLAH / RYAN</p>
                <p className="hero-identity__role">
                  TELECOMMUNICATIONS ENGINEERING STUDENT · PENS
                </p>
              </div>
            </div>
            <h1
              id="hero-title"
              aria-label="Digital craft. Grounded in engineering."
            >
              <span className="hero-title__line" aria-hidden="true">
                {renderHeroWords("Digital craft.", 0)}
              </span>
              <span
                className="hero-title__line hero-title__line--accent"
                aria-hidden="true"
              >
                {renderHeroWords("Grounded in engineering.", 14)}
              </span>
            </h1>
            <p className="hero-copy__intro">
              Telecommunications student and web developer building useful
              digital experiences, from thoughtful interfaces to connected
              systems.
            </p>
            <div className="hero-actions">
              <a className="button-primary" href="#work">
                Explore selected work
              </a>
              <a className="text-link" href="#contact">
                Get in touch
              </a>
            </div>
            <SocialLinks className="hero-socials" />
          </div>
        </div>
        <a className="scroll-cue" href="#expertise">
          SCROLL TO EXPLORE
        </a>
      </section>

      <section className="about-section content-width" id="about">
        <div className="about-section__copy">
          <div className="section-index">
            <span>01</span>
            <span>ABOUT ME</span>
          </div>
          <h2>Curious by nature. Practical by design.</h2>
          <p>
            I’m Ryan, a software engineering graduate and Telecommunications
            Engineering student at PENS. I enjoy turning complex ideas into
            clear, useful products, and I’m especially interested in networking,
            cloud computing, and digital infrastructure.
          </p>
          <a
            className="text-link"
            href="https://www.linkedin.com/in/aryanto-tri-nashrullah-a588a2415"
            target="_blank"
            rel="noreferrer"
          >
            More about my background
          </a>
        </div>
        <AboutPortrait />
      </section>

      <section className="intro-section content-width" id="expertise">
        <div className="section-index">
          <span>02</span>
          <span>WHAT I DO</span>
        </div>
        <div className="intro-section__content">
          <h2>
            Software meets hardware.
            <br />
            <span>Curiosity connects the two.</span>
          </h2>
          <p>
            I work across frontend and backend development, hosting and server
            management, and the networks that bring digital products together.
            I care about practical ideas, dependable systems, and details that
            make technology easier to use.
          </p>
          <p className="capabilities">
            <span>WEB & BACKEND</span>
            <span>NETWORKING</span>
            <span>CLOUD & SERVERS</span>
            <span>TELECOMMUNICATIONS</span>
          </p>
        </div>
      </section>

      <section className="work-section content-width" id="work">
        <div className="section-heading">
          <div className="section-index">
            <span>03</span>
            <span>SELECTED WORK</span>
          </div>
          <h2>Built to be useful.</h2>
          <p>A few projects shaped by real needs and practical problem solving.</p>
        </div>

        <PortfolioFolders {...portfolioFiles} />
      </section>

      <section className="journey-section" id="journey">
        <div className="content-width">
          <div className="section-heading">
            <div className="section-index">
              <span>04</span>
              <span>THE JOURNEY</span>
            </div>
            <h2>Learning by building.</h2>
            <p>
              A path from software engineering into telecommunications,
              connected by a lasting interest in how things work.
            </p>
          </div>

          <div className="journey-grid">
            <div className="journey-column">
              <h3>Education</h3>
              <div className="timeline">
                {education.map((item) => (
                  <article className="timeline-entry" key={item.institution}>
                    <p className="timeline-entry__period">{item.period}</p>
                    <h4>{item.program}</h4>
                    <p className="timeline-entry__place">{item.institution}</p>
                    {item.description && (
                      <p className="timeline-entry__description">
                        {item.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>

            <div className="journey-column">
              <h3>Experience</h3>
              <div className="timeline">
                {experience.map((item) => (
                  <article className="timeline-entry" key={item.organization}>
                    <p className="timeline-entry__period">{item.period}</p>
                    <h4>{item.role}</h4>
                    <p className="timeline-entry__place">{item.organization}</p>
                    <p className="timeline-entry__description">
                      {item.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <InteractiveIdCard />
      <CommunityCorner
        loadComments={loadPortfolioComments}
        postComment={postPortfolioComment}
        loadScores={loadDroneWarScores}
        saveScore={saveDroneWarScore}
      />
      <section className="contact-section" id="contact">
        <div className="content-width contact-section__inner">
          <div className="contact-copy">
            <div className="section-index section-index--light">
              <span>07</span>
              <span>CONTACT</span>
            </div>
            <h2>
              Have a good
              <br />
              <span>problem to solve?</span>
            </h2>
            <p>
              Open to thoughtful collaborations, freelance work, and
              conversations about technology.
            </p>
            <a
              className="contact-email"
              href="mailto:aryantotrinasrullah77@gmail.com"
            >
              aryantotrinasrullah77@gmail.com
            </a>
            <SocialLinks className="contact-socials" />
          </div>

          <form className="contact-form" onSubmit={handleContactSubmit}>
            <label>
              <span>Your name</span>
              <input name="name" autoComplete="name" required />
            </label>
            <label>
              <span>Email address</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </label>
            <label>
              <span>What would you like to discuss?</span>
              <textarea name="message" rows={4} required />
            </label>
            <button type="submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send message"}
            </button>
            {status && (
              <p className="form-status" role="status">
                {status}
              </p>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
