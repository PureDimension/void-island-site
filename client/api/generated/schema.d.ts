export interface paths {
    "/api/v1/auth/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 读取当前浏览器 Cookie 对应的身份。只读，不续期。响应禁止缓存。 */
        get: operations["getCurrentSession"];
        put?: never;
        /** @description 用账号和密码建立当前浏览器会话。账号是字符串，永久账号沿用已有格式。 */
        post: operations["login"];
        /** @description 撤销当前会话并清除 Cookie，重复调用结果相同。 */
        delete: operations["logout"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/home": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 主页配置及最多五条最近更新摘要。文档入口由配置决定，点击后请求文章详情。 */
        get: operations["getHome"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/blog/sections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getSections"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/blog/posts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 栏目内先按标签筛选，再按 pinOrder 降序（null 最后）、publishedDate 降序（null 最后）、slug 升序排列后分页。额外参数、重复参数和无效分页值返回 400。列表不含正文。 */
        get: operations["listPosts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/blog/posts/{section}/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPost"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/celis/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 读取 project/Celis/description.md 中的星伞计划介绍。 */
        get: operations["getCelisOverview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Home: {
            mainSections: components["schemas"]["SectionSummary"][];
            subProjects: {
                title: string;
                color: string;
                description: string;
                ID: string;
            }[];
            headline: {
                description: string;
            };
            selfIntroduce: {
                description: string;
                author: string;
                avatarUrl: string;
                documentSection: string;
                documentsTitle: string;
                documents: {
                    label: string;
                    slug: string;
                    highlighted: boolean;
                }[];
                socialLinks: {
                    label: string;
                    href: string;
                    icon: string;
                }[];
                friendLinks: {
                    label: string;
                    slug: string;
                    contentVariant: string;
                    count: number;
                };
            };
            recentPosts: components["schemas"]["PostSummary"][];
        };
        SectionSummary: {
            title: string;
            titleOn: string;
            titleOff: string;
            color: string;
            style: string;
            description: string;
            themeColors: {
                bg1: string;
                bg2: string;
                card: string;
                altDark: string;
            };
        };
        Section: {
            title: string;
            titleOn: string;
            titleOff: string;
            color: string;
            style: string;
            description: string;
            themeColors: {
                bg1: string;
                bg2: string;
                card: string;
                altDark: string;
            };
            tags: string[];
        };
        PostSummary: {
            section: string;
            slug: string;
            title: string;
            excerpt: string | null;
            publishedDate: string | null;
            /** Format: date-time */
            updatedAt: string | null;
            tags: string[];
            pinOrder: number | null;
            encrypted: boolean;
        };
        PostDetail: {
            section: string;
            slug: string;
            title: string;
            excerpt: string | null;
            publishedDate: string | null;
            /** Format: date-time */
            updatedAt: string | null;
            tags: string[];
            pinOrder: number | null;
            encrypted: boolean;
            content: string;
            encryption: null | {
                verify: string;
                salt: string;
                iv: string;
                iterations: number;
            };
        };
        PostPage: {
            items: components["schemas"]["PostSummary"][];
            page: number;
            pageSize: number;
            hasMore: boolean;
        };
        CelisOverview: {
            title: string;
            content: string;
            /** @enum {string} */
            format: "markdown";
        };
        Error: {
            error: {
                code: string;
                message: string;
            };
        };
        Identity: {
            /** @description 跨项目稳定用户标识 */
            id: string;
            /** @description 实际登录账号，作为字符串原样处理 */
            account: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getCurrentSession: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 有效身份；如果匿名、会话已结束或账号已失效则返回 user 为 null。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        user: components["schemas"]["Identity"] | null;
                    };
                };
            };
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    account: string;
                    /** Format: password */
                    password: string;
                };
            };
        };
        responses: {
            /** @description 设置 HttpOnly 会话 Cookie。响应体只包含用户身份。 */
            200: {
                headers: {
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        user: components["schemas"]["Identity"];
                    };
                };
            };
            /** @description 请求格式有误 */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 账号凭据无效或账号不可用 */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 尝试过于频繁 */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 已退出，无响应体 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getHome: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 成功 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Home"];
                };
            };
            /** @description 请求参数无效 */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 资源不存在 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 服务异常 */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getSections: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 成功 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Section"][];
                };
            };
            /** @description 请求参数无效 */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 资源不存在 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 服务异常 */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listPosts: {
        parameters: {
            query: {
                section: string;
                tag?: string;
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 成功 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostPage"];
                };
            };
            /** @description 请求参数无效 */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 资源不存在 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 服务异常 */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getPost: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                section: string;
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 成功 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostDetail"];
                };
            };
            /** @description 请求参数无效 */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 资源不存在 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 服务异常 */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getCelisOverview: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 项目介绍 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CelisOverview"];
                };
            };
            /** @description 介绍尚未发布 */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description 服务异常 */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
}
