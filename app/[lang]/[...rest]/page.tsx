import { notFound } from "next/navigation";

/** Routes unknown pages through the localized, layout-wrapped not-found UI. */
export default function CatchAll() {
  notFound();
}
