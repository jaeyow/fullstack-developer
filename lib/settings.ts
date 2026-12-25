// Settings the site owner fills in. The site works with every value left empty;
// each one only switches a feature on.

/**
 * Giscus comments on articles (https://giscus.app).
 *
 * To turn them on:
 * 1. Install the giscus app on the GitHub repository (https://github.com/apps/giscus).
 * 2. Enable discussions on the repository and pick the category comments go to.
 * 3. Open https://giscus.app, choose the repository and category, and copy the
 *    four values below from the snippet it generates.
 *
 * While repo, repoId or categoryId are empty, the comments section stays hidden
 * and no script is loaded.
 */
export const giscus = {
  /** The GitHub repository, as "owner/name". */
  repo: "",
  /** The repository id, from the giscus.app snippet. */
  repoId: "",
  /** The discussions category comments are filed under. */
  category: "Announcements",
  /** The category id, from the giscus.app snippet. */
  categoryId: "",
};