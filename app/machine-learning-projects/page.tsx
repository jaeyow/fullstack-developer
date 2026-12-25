import type { Metadata } from "next";
import { Masthead } from "@/components/masthead";
import { pages } from "@/lib/content";
import { renderSections } from "@/lib/markdown";

export const metadata: Metadata = {
  title: "Machine Learning Projects",
  description:
    "Data science and machine learning projects by J.O. Reyes: recommender systems, AutoML, image classification and race prediction, with the code for each.",
  alternates: { canonical: "/machine-learning-projects/" },
};

export default async function MachineLearningProjects() {
  const page = pages.find((entry) => entry.slug === "machine-learning-projects");
  if (!page) throw new Error("content/pages/machine-learning-projects.md is missing");
  const { intro, sections } = await renderSections(page.body);

  return (
    <>
      <Masthead title={page.title}>
        <div className="max-w-[60ch] text-lg text-soft">{intro}</div>
      </Masthead>
      <div className="wrap py-12">
        <div className="card-grid-projects">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="grid scroll-mt-8 content-start gap-3 rounded-[18px] bg-card p-[22px]"
            >
              <h2 className="font-head text-[22px] leading-[1.18] font-semibold text-balance">
                {section.title}
              </h2>
              <div className="prose compact">{section.content}</div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}