import { NovaSectionHeading, NovaTitleIcon } from "@/components/storefront/nova/section-heading";

type Props = {
  title?: string | null;
  body?: string | null;
};

/** Trust copy comes from store settings. Nothing is rendered when the text is empty. */
export function NovaTrustSection({ title, body }: Props) {
  const heading = title?.trim() ?? "";
  const text = body?.trim() ?? "";
  if (!text) return null;

  return (
    <section className="space-y-5 md:space-y-6">
      {heading ? <NovaSectionHeading title={heading} icon={<NovaTitleIcon />} /> : null}
      <p className="text-sm leading-7 text-gray-600">{text}</p>
    </section>
  );
}
