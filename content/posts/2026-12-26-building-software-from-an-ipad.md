---
title: "Leaving the laptop at home: building software from an iPad"
excerpt: "Packing for a trip, I wondered if I could leave the laptop at home and still build software. So I rebuilt this blog using only an iPad and my voice."
date: 2026-12-26
tags: ["AI", "Coding Agents", "NextJS", "Vercel", "Jekyll", "DGX Spark"]
topic: Front end
cover: /images/ipad-rebuild/old-and-new.webp
share_image: /images/ipad-rebuild/surface-c-o9hnzq_ra-unsplash.jpg
caption: "**Before**, on Jekyll → **After**, on Next.js"
---

## To bring the laptop, or not?

It was Christmas Day and I was at home packing for a week-long overseas trip. I was debating if I should bring my laptop with me, because on my downtime I like to build software, and the laptop is the way I usually do it. However, I didn't really want to lug a laptop around.

So I thought, what if this is the best time to give it a go using an iPad? I have a DGX Spark at home (a small but powerful computer made by NVIDIA for running AI) and it is connected all the time, so all the iPad really needs to do is talk to it.

I already had a project waiting. I moved this blog to Jekyll years ago, and while I loved just writing Markdown and pushing it to git, I never really got to like Liquid, its templating language. I said so here [back in 2021](/penny-pinching-using-jamstack/), and a week later I was writing about [NextJS](/pre-render-strategies-with-nextjs/). It only took me five years to put the two together!

In this post we will go through my setup, the steps, what was difficult, and the way forward for this blog. There is no code to follow, so if you are thinking of trying this yourself, this one is for you.

## My setup

- **The iPad**, a 13-inch iPad Air M2, which is just a window to everything else.
- **[Tailscale](https://tailscale.com/)**, a private network that lets the iPad reach the DGX Spark from anywhere.
- **[Wispr Flow](https://wisprflow.ai/)**, which turns what I say into text. This is how I "typed" almost everything.
- **[Herdr](https://herdr.dev/)**, which keeps my AI agents running on the DGX Spark, even when I put the iPad down. I already use it on my MacBook, and that works out really well.
- **[Herdr Projects](https://github.com/jbutton/herdr-projects)**, a board of tasks on top of Herdr. I tell one agent, the Coordinator, what I want, and it hands out the work to the others.

There are two kinds of agents doing the work:

- **[Claude Code](https://claude.com/claude-code)**, which does the planning, the reviews and the harder tasks.
- **[Oh My Pi](https://omp.sh/)**, a coding agent that I use with [Qwen4 35B A3B](https://mia-ai.net/models/Qwen4-35B-FP8-DGX-Spark), a smaller open model that runs on the DGX Spark itself. This one gets the simpler tasks.

![The iPad connects over Tailscale to the DGX Spark at home, where the Coordinator hands out work to Claude Code and Oh My Pi](/images/ipad-rebuild/my-setup.webp)

## So how did it go?

Most of my part was talking and deciding.

### Step 1: Answer a lot of questions

Before we built anything, the Coordinator asked me questions. Do we keep the same blog or start a new one? Where do we host it? I wanted the same blog but modernised, with every old link still working.

### Step 2: Look at some mockups

This was the one thing that was worrying me. When I'm building a website on my MacBook, I can easily review it, have a look at how it looks, how it operates, and how the user interface feels. Would I still be able to do that on an iPad?

However, I found that it was still as convenient. For example, when I asked for the website to be restyled, Claude gave me three prototypes to select from, and I could open and play with each one right there on the iPad.

![Three homepage prototypes side by side: a white one with blue lines, a dark green one with a map of dots, and an orange one with ripples](/images/ipad-rebuild/three-prototypes.webp)

I picked the second one, asked for it to be lighter, and for it to cover the whole page. It was as convenient as it was on my MacBook!

### Step 3: Let the agents build it

We split the work into five tasks. When an agent finished one, another one reviewed it, and only then did it come to me. I opened each version of the site on my iPad, and if I was happy with it, I said "approved".

### Step 4: Go live

Lastly, we moved the site from GitHub Pages to [Vercel](https://vercel.com/) and pointed my domain to it. We started building at around 2:30 in the afternoon, and by around midnight the new blog was live.

That seems like a long time, however I wasn't actually working on it continuously. Remember, I was packing! So there was a lot of time in between, where I just left the agents to it and checked in every now and then.

## But did you look at the code?

No, I didn't even need to look at the new source code! And to be honest, I have already kind of forgotten about the old one too.

I've been building software for a long time, and I've always been very, very close to the code. This is the first time that I've been kind of hands off. I don't really have a choice on an iPad I guess, so it became my forcing function, which is good! Because I can't work the way I usually do, I was forced to build my workflow around this quite convenient medium.

That doesn't mean that nobody checked it. There are 245 automated tests that open the site in a real browser, and I looked at the pages myself before I approved anything.

However, this is only my personal blog. If this was something that takes payments, I would be a lot more careful.

## What was difficult?

**My keyboard didn't work with Wispr Flow.** I started with a hardware keyboard on the iPad, however Wispr Flow didn't support it. In hindsight, it was well and good, because all I need is its on-screen keyboard with the microphone button, which means I can leave the hardware keyboard behind when I travel.

It doesn't always hear me correctly though, Vercel became "Versal" and Oh My Pi became "Ollama Pi". Luckily, the agents understood what I meant.

**Getting used to Herdr Projects took some time.** I had to learn how to orchestrate the whole thing from the iPad. It clicked when I stopped managing terminals myself, and just told the Coordinator what I wanted.

**Qwen4 kept doubting itself.** It would go around in circles, second-guessing what it had already decided.

We limited how long it was allowed to think and that helped, but Claude still had to finish two of its tasks.

**And we broke the blog.** On Christmas night. I merged the new site before I moved my domain, and for up to an hour, anyone opening one of my articles was greeted with "Page not found". So if you are planning a similar move, point your domain to the new site first, and merge after.

## My favourite part

If you open the [homepage](/), have a look at the map at the top. Every dot is one of my posts, and you can tap on any of them to see which one it is and open it.

It is a cool way to look back at what I have written here since 2019, and it was fun reading the old posts again.

I used to specialise in the front end, so there's a lot about [website optimisation](/website-performance-series-part-1/) and getting pages to load fast the first time. I did a lot of backend too, so the ones about [DynamoDB](/common-dynamodb-misconceptions/) were fun to read again.

And obviously, there are a lot of [machine learning](/general-assembly-data-science-bootcamp-week-10/) posts. All of these were handwritten, and that made them really fun to go back to.

## How I will write from now on

This post is the first one that I made this way. I talk, the AI asks me questions, and it writes a draft from what I said, which I then read on the iPad, and when I approve it, it goes live.

What was important for me is that it still sounds like me, so every draft is checked against the posts that I have written here since 2019. These are my own thoughts, spoken out loud instead of typed, and I review every single word. I just wanted an easier and more convenient way of writing them down.

## Conclusion

So, do I need to bring the laptop? For this project at least, I didn't.

I'll continue using this setup and improving the workflow until I'm confident that I can do everything on the iPad. It would be awesome if I could, but that's the point, this is the time to play with these things.

For me though, the real test is in five years' time. When I read this post again, I want to enjoy it as something that I wrote myself, because I did.

## Resources

- [Tailscale](https://tailscale.com/)
- [Wispr Flow](https://wisprflow.ai/)
- [Herdr](https://herdr.dev/)
- [Herdr Projects](https://github.com/jbutton/herdr-projects)
- [Oh My Pi](https://omp.sh/)
- [Qwen4 35B A3B for the DGX Spark](https://mia-ai.net/models/Qwen4-35B-FP8-DGX-Spark), by Mia's AI Lab
- [Matt Pocock's skills](https://github.com/mattpocock/skills), where the question and answer part comes from
- [The suitcase photo](https://unsplash.com/photos/an-overhead-view-of-a-person-packing-a-suitcase-C-o9HNzQ_rA) shown when this post is shared, by Surface on Unsplash
