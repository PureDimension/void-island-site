import type { components } from "../../client/api/generated/schema";
import site from "../../config/site.json";
import friendLinks from "../../config/friend-links.json";
import { blogService } from "../blog/service";

async function getHome(): Promise<components["schemas"]["Home"]> {
  return {
    ...site,
    selfIntroduce: {
      ...site.selfIntroduce,
      friendLinks: { ...site.selfIntroduce.friendLinks, items: friendLinks },
    },
    recentPosts: await blogService.recent(5),
  };
}
export { getHome };
