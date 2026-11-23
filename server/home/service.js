const site = require("../../config/site.json");
const { blogService } = require("../blog/service");

async function getHome() {
  const [recentPosts, friends] = await Promise.all([
    blogService.recent(5),
    blogService.detail(site.selfIntroduce.documentSection, site.selfIntroduce.friendLinks.slug),
  ]);
  return {
    ...site,
    selfIntroduce: {
      ...site.selfIntroduce,
      friendLinks: {
        ...site.selfIntroduce.friendLinks,
        count: (friends.content.match(/class="friend-link-anchor"/g) || []).length,
      },
    },
    recentPosts,
  };
}
module.exports = { getHome };
