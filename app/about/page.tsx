import type { Metadata } from "next";
import Image from "next/image";
import { Masthead } from "@/components/masthead";
import { imageInfo } from "@/lib/images";
import { author, social } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Jose Reyes — machine learning, AWS and full stack development in Sydney. Author of Full Stack Developer Tips.",
  alternates: { canonical: "/about/" },
};

export default async function About() {
  const [avatar, cert] = await Promise.all([
    imageInfo(author.avatar),
    imageInfo(author.cert.image),
  ]);

  return (
    <>
      <Masthead title="About" />
      <div className="wrap py-12">
        <div className="grid gap-10 sm:grid-cols-[250px_minmax(0,1fr)] sm:gap-14">
          <Image
            src={author.avatar}
            alt={`Portrait of ${author.name}`}
            {...avatar}
            sizes="(min-width: 640px) 250px, 50vw"
            className="h-auto w-full max-w-[250px] rounded-[18px] object-cover"
          />
          <div className="grid content-start gap-7">
            <div className="grid gap-2.5">
              <p className="font-head text-[26px] font-semibold">{author.name}</p>
              <p className="max-w-[55ch] text-lg">{author.bio}</p>
              <p className="text-soft">{author.location}</p>
            </div>
            <a
              href={author.cert.url}
              target="_blank"
              rel="noopener"
              className="flex w-fit items-center gap-3.5 rounded-[14px] bg-card p-3.5 hover:bg-card-hover"
            >
              <Image
                src={author.cert.image}
                alt=""
                {...cert}
                sizes="100px"
                className="h-12 w-auto"
              />
              <span className="text-[15px] font-medium">{author.cert.label}</span>
            </a>
            <ul aria-label="Profiles" className="flex flex-wrap gap-2.5">
              {social.map(({ label, href }) => (
                <li key={href}>
                  <a
                    href={href}
                    rel="me noopener"
                    className="inline-block rounded-full bg-card px-4 py-1.5 text-[15px] hover:bg-card-hover"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}