"use client";

import Image from "next/image";
import { useState } from "react";
import type { CSSProperties } from "react";

type FolderId = "projects" | "certificates" | "awards";

export type PortfolioFile = {
  title: string;
  category: string;
  description: string;
  image?: string;
  imageVariant?: "mobile";
  stack?: string;
};

type PortfolioFoldersProps = {
  projects: PortfolioFile[];
  certificates: PortfolioFile[];
  awards: PortfolioFile[];
};

export default function PortfolioFolders({
  projects,
  certificates,
  awards,
}: PortfolioFoldersProps) {
  const folders: {
    id: FolderId;
    title: string;
    files: PortfolioFile[];
    emptyMessage?: string;
  }[] = [
    { id: "projects", title: "Projects", files: projects },
    {
      id: "certificates",
      title: "Certificates",
      files: certificates,
      emptyMessage: "No certificates have been added yet.",
    },
    { id: "awards", title: "Awards", files: awards },
  ];
  const [selectedId, setSelectedId] = useState<FolderId>("projects");
  const activeFolder =
    folders.find((folder) => folder.id === selectedId) ?? folders[0];

  return (
    <div className="portfolio-folders">
      <div className="folder-selector" aria-label="Portfolio folders">
        {folders.map((folder, index) => (
          <button
            key={folder.id}
            className={`folder-choice${selectedId === folder.id ? " is-active" : ""}`}
            type="button"
            aria-pressed={selectedId === folder.id}
            onMouseEnter={() => setSelectedId(folder.id)}
            onFocus={() => setSelectedId(folder.id)}
            onClick={() => setSelectedId(folder.id)}
          >
            <span className="folder-choice__stack" aria-hidden="true">
              <span className="folder-choice__sheet folder-choice__sheet--back" />
              <span className="folder-choice__sheet folder-choice__sheet--front" />
              <span className="folder-choice__cover">
                <span className="folder-choice__tab" />
                <span className="folder-choice__code">
                  {folder.id === "projects"
                    ? "</>"
                    : folder.id === "certificates"
                      ? "CERT"
                      : "AWD"}
                </span>
                <span className="folder-choice__number">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </span>
            </span>
            <span className="folder-choice__label">
              <span>{folder.title}</span>
              <span className="folder-choice__count">
                {String(folder.files.length).padStart(2, "0")}
              </span>
            </span>
          </button>
        ))}
      </div>

      <section
        className="folder-drawer"
        aria-label={`${activeFolder.title} folder contents`}
        aria-live="polite"
      >
        <div className="folder-drawer__heading">
          <p>{activeFolder.title} / FILES</p>
          <span>{String(activeFolder.files.length).padStart(2, "0")} ITEMS</span>
        </div>

        {activeFolder.files.length > 0 ? (
          <div
            className={`folder-documents${activeFolder.id === "certificates" ? " folder-documents--certificates" : ""}`}
          >
            {activeFolder.files.map((file, index) => {
              return (
                <article
                  className="folder-document"
                  key={`${activeFolder.id}-${file.title}`}
                  style={{ "--sheet-order": index } as CSSProperties}
                >
                  {file.image && (
                    <div
                      className={`folder-document__image${activeFolder.id !== "projects" ? " folder-document__image--document" : ""}${file.imageVariant === "mobile" ? " folder-document__image--mobile" : ""}`}
                    >
                      <Image
                        src={file.image}
                        alt={`${file.title} preview`}
                        fill
                        sizes="(max-width: 720px) calc(100vw - 3rem), (max-width: 1000px) 44vw, 30vw"
                        unoptimized={file.image.startsWith("http")}
                      />
                      <a
                        className="folder-document__image-link"
                        href={file.image}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open full image: ${file.title}`}
                      />
                    </div>
                  )}
                  <p className="folder-document__category">{file.category}</p>
                  <h3>{file.title}</h3>
                  <p className="folder-document__description">
                    {file.description}
                  </p>
                  {file.stack && (
                    <p className="folder-document__stack">{file.stack}</p>
                  )}
                  {activeFolder.id === "projects" && (
                    <a className="folder-document__link" href="#contact">
                      Discuss a similar project
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="folder-empty">
            <span aria-hidden="true">{"{ }"}</span>
            <p>{activeFolder.emptyMessage}</p>
          </div>
        )}
      </section>
    </div>
  );
}
