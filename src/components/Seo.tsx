// LotoPro — SEO por página: título e meta description.
// A descrição lista as 8 loterias do app.
import { useEffect } from "react";
import { SEO_DESCRIPTION } from "../lib/copy";

export function Seo({
  title,
  description = SEO_DESCRIPTION,
}: {
  title: string;
  description?: string;
}) {
  useEffect(() => {
    document.title = `${title} — LotoPro`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", description);
  }, [title, description]);
  return null;
}
