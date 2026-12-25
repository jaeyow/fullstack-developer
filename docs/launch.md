# Launch guide

How to move fullstackdeveloper.tips from GitHub Pages (Jekyll) to Vercel (Next.js), in order.
[What was checked](#what-was-checked) before launch is at the end.

Until step 4 nothing changes for visitors. Do not merge `nextjs` into `master` before step 5: GitHub
Pages publishes from `master`, so that would break the live site while the domain still points at it.

## 1. Keep the old version as a fallback

Make a branch of the old site. On your computer, in the repo:

```sh
git fetch origin
git push origin origin/master:refs/heads/jekyll-site
```

Check: https://github.com/jaeyow/fullstack-developer/tree/jekyll-site shows `_config.yml`, `_posts`
and `CNAME`. Never change or delete this branch.

## 2. Connect the repo to Vercel

1. Sign in at https://vercel.com with GitHub, choose **Add New… → Project** and import
   `jaeyow/fullstack-developer`.
2. Set **Framework Preset** to **Next.js**. Vercel may suggest Jekyll, because it looks at `master`
   first. Leave the other settings as they are; there are no environment variables. Press **Deploy**.
3. This first deployment is built from `master`, the old site, so it fails or looks wrong. That is
   expected, and the live site is not touched.
4. In the project, open **Settings → Environments → Production → Branch Tracking**, enter `nextjs` and
   save.
5. Open **Analytics** and press **Enable**. The site already has the script.
6. Vercel deploys on the next push to `nextjs`, so push an empty commit:

   ```sh
   git switch nextjs && git pull
   git commit --allow-empty -m "Deploy to Vercel"
   git push
   ```

Check, when the deployment says **Ready**, on the project's `….vercel.app` address (the one under
**Domains** on the project page; addresses of single deployments may ask for a Vercel login):

- [ ] The homepage shows the post map, and a dot opens its article.
- [ ] A few articles look right, with images, code and photo credit.
- [ ] `/search/?q=aws` finds posts.
- [ ] `/jose-reyes-resume/` goes to `/about/`, and `/feed.xml` opens.
- [ ] It looks right on your own phone. (Only Chrome was tested, so try Safari and Firefox if you can.)

## 3. Turn on comments

1. On GitHub: **Settings → General → Features**, tick **Discussions**.
2. Install the app at https://github.com/apps/giscus, for `jaeyow/fullstack-developer` only.
3. At https://giscus.app enter `jaeyow/fullstack-developer` and choose the **Announcements** category,
   so that only you and Giscus can start discussions. The page then shows a script. Ignore its other
   options; the site sets them itself.
4. On `nextjs`, copy three values from that script into `lib/settings.ts`, then commit and push:

   | In `lib/settings.ts` | From the script |
   | --- | --- |
   | `repo` | `data-repo` (`jaeyow/fullstack-developer`) |
   | `repoId` | `data-repo-id` |
   | `categoryId` | `data-category-id` |

   `category` is already `Announcements`.

Check: once deployed, a comment box shows under an article. A test comment appears under
**Discussions** on GitHub; delete it there. Comments from the old site's Disqus do not move over.

Comments can also wait until after the launch. Without the ids the section stays hidden.

## 4. Point the domain at Vercel

1. In Vercel: **Settings → Domains**, add `fullstackdeveloper.tips` to **Production**. If Vercel
   offers to add `www` with a redirect, choose `fullstackdeveloper.tips` as the main address. (`www`
   does not work today, so it is an extra.)
2. Vercel shows the DNS records it wants. Use the values on that page, not ones from a blog post.
3. At the domain's DNS provider (the name servers are Namecheap's: **Domain List → Manage →
   Advanced DNS**), take a screenshot of all records first. Then:
   - Delete the four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and
     `185.199.111.153`.
   - Add the `A` record for `@` that Vercel shows, and the `CNAME` for `www` if you added it.
   - Keep everything else. The `MX` and `TXT` records are your email forwarding.

   Do **not** move the name servers to Vercel. That would stop the email forwarding.
4. Leave GitHub Pages on. It is the quickest way back.

The change can take about an hour, because the old records may be remembered that long. Visitors see
either the old or the new site meanwhile. Check afterwards:

- [ ] `dig +short fullstackdeveloper.tips` shows only Vercel's address.
- [ ] Vercel's **Domains** page says **Valid Configuration**.
- [ ] https://fullstackdeveloper.tips shows the new site, with a padlock. The certificate can take a
      few minutes.
- [ ] `curl -sI https://fullstackdeveloper.tips | grep -i server` says `Vercel`.
- [ ] These old addresses work: `/seeing-the-bff-pattern-used-in-the-wild/`, `/year-archive/`,
      `/jose-reyes-resume/`, `/feed.xml`, `/sitemap.xml`.
- [ ] Mail to your address at the domain still arrives, if you use one.
- [ ] Vercel's **Analytics** shows your visit (turn off your ad blocker).
- [ ] In Google Search Console, if you use it, send in `https://fullstackdeveloper.tips/sitemap.xml`
      again.

Wait a few days before step 5, so going back stays easy.

## 5. Make `master` the main branch again

Only when step 4 is done and the new site has been fine:

1. On GitHub, open a pull request from `nextjs` into `master` and merge it.
2. In Vercel: **Settings → Environments → Production → Branch Tracking**, change `nextjs` to `master`.
3. On GitHub: **Settings → Pages**. Remove the custom domain, then open the **⋯** menu beside
   "Your site is live at" and choose **Unpublish site**.
4. Delete the `CNAME` file on `master`; only GitHub Pages used it. GitHub may already have done so when
   you removed the custom domain, so get its latest commits first:

   ```sh
   git switch master && git pull
   ls CNAME   # "No such file": GitHub has deleted it, and you are done
   git rm CNAME && git commit -m "Remove the GitHub Pages domain file" && git push
   ```

Check: the last commit on `master` makes a **Production** deployment from `master` in Vercel, and
https://fullstackdeveloper.tips still works. From now on, a push to `master` publishes (except after
an Instant Rollback, see [step 6](#6-going-back)). You can delete the `nextjs` branch; keep `jekyll-site`.

## 6. Going back

**One bad change on the new site.** In Vercel, open **Deployments**, pick the last good one, and choose
**Instant Rollback** from its **⋯** menu. No DNS change is needed. (On Vercel's free Hobby plan, only the
deployment just before the current one can be chosen.)

After a rollback Vercel **stops publishing new pushes**. They are still built, but visitors keep
seeing the version you went back to. So when you have pushed a fix:

1. In **Deployments**, wait until the fix says **Ready**, and look at it there.
2. Choose **Promote to Production** from its **⋯** menu (or **Undo Rollback** on the project page, and
   pick it). This ends the rollback.
3. Check that the fix shows on https://fullstackdeveloper.tips. Later pushes publish by themselves
   again.

**Back to the old site, before step 5.** GitHub Pages still has it:

1. At the DNS provider, delete Vercel's `A` record (and the `www` `CNAME`, if you added it) and put
   back the four `185.199.…` records from step 4.
2. Wait up to an hour, and check that `dig +short fullstackdeveloper.tips` shows those four.

**Back to the old site, after step 5.** First publish the fallback branch:

1. On GitHub: **Settings → Pages**, source **Deploy from a branch**, branch `jekyll-site`, folder
   `/ (root)`.
2. Enter `fullstackdeveloper.tips` as the custom domain and save.
3. Pages publishes on the next commit to that branch, so push an empty one:

   ```sh
   git fetch && git switch jekyll-site
   git commit --allow-empty -m "Publish again"
   git push
   ```

4. Change the DNS as above. When GitHub has made a certificate, tick **Enforce HTTPS**.

After a while on Vercel, GitHub's certificate runs out (the present one on 29 January 2027). Going
back after that gives a security warning until GitHub has made a new one, usually within an hour.

## What was checked

On 25 December 2026, on a production build on a local computer. Vercel itself could not be tested.

| Check | Result |
| --- | --- |
| `npm run check` after a clean install (`npm ci`) | Passes: types, lint, search test, build, then 46 pages, 764 links and images and 249 old image addresses |
| `npm run test:browser`, in Chrome at seven screen sizes | Passes: 245 tests; 7 more are for touch only or mouse only, and are skipped at the other sizes |
| Text of the 39 articles against the live site | Same words, apart from the differences below |
| Code blocks | Same in all 39, apart from a stray space before each line of one in the Umbraco article, now gone |
| Images | All there; three have new file names |
| Tables of contents | Same, without the "Part of the … Series" line, which was never a real section |
| `canonical_url` | Same in all 39 |
| Photo credits | All 39 are back under the cover image, same text as before |
| Phone (360 px), tablet (820 px) and desktop (1440 px), light and dark | All 47 pages, 404 page included, in all six combinations: nothing scrolls sideways, no script errors. The accessibility scan (axe) found two things, listed below |
| Keyboard | The map, search and links work, and focus is visible at every stop on the five pages tried |
| Reduced motion | The map stands still, and its dots and labels still work |
| AdSense, Disqus, old Google Analytics, Jekyll | Nothing left in the code or the built site. `/ads.txt` gives a 404. Only the `CNAME` file for GitHub Pages stays, until step 5 |

Lighthouse, phone settings, one run each:

| Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Homepage | 100 | 100 | 96 | 100 |
| `/build-recommender-systems-the-easy-way-in-aws/` | 99 | 100 | 96 | 100 |
| `/website-performance-series-part-3/` | 99 | 100 | 96 | 100 |
| `/seeing-the-bff-pattern-used-in-the-wild/` | 99 | 100 | 96 | 100 |

The 4 points missing from best practices are the analytics script, which only exists on Vercel.

**Fixed along the way**

- Links around a picture without a description had no name for screen readers, in six articles. They
  now say where they lead.
- Empty jump marks inside an article were turned into nameless links.
- One code block in "Updating React Context does not update my component" had lost a space of indentation.
- A dash in the quote in the Metaflow and SageMaker article had become two hyphens.
- The "AWS Lambda" link in part 2 of the recommender series goes to AWS Lambda.
- The two renamed images also redirect when their commas are written as `%2C`.
- On the post map, a dot beside an open label opens its own article. A tap could also be lost when the
  label came up under the finger; that is fixed too.

**Different from the old site on purpose**

- Code that was loaded from GitHub Gist (four pieces, in three articles) is now in the page, with a
  link to the gist.
- Three numbered lines in part 3 of the performance series are now a real list.
- `webpack-bundle-analyzer.gif` became a smaller `.webp`, and the two images with commas in their names
  were renamed. The old addresses still work.
- A few links between articles that were broken or took a detour now go straight to the right place.

**Known, and left as it is**

- 89 of the 229 pictures on the pages have no description for screen readers. The old posts had none
  either.
- On the search page, axe objects to links inside the result list. The keyboard works there.
- The DynamoDB article writes some words in red and other colours, to match a screenshot. They have
  little contrast.
- Not tried: Safari, Firefox, a real phone, or a real screen reader.
