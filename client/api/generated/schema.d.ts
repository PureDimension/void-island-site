export interface paths {
    "/api/v1/auth/{project}/session": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description 当前登录的项目，各自校验账号并维护独立 Cookie。 */
                project: "lepidEye" | "aether";
            };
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
    "/api/v1/projects/aether/manuals/{manual}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 根据手册类型获取公开的 Markdown 手册。 */
        get: operations["getAetherManual"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/aether/tickets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description 访客领取九位临时账号，72 小时有效。成功后设置天境登录 Cookie，初始密码只在本次响应显示。 */
        post: operations["issueAetherTicket"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/aether/tickets/permanent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description 访客使用自选账号和密码即时开通天境永久车票。账号在天境内唯一，九位数字保留给临时车票。 */
        post: operations["issuePermanentAetherTicket"];
        delete?: never;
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
        /** @description 主页配置及最多五条最近更新摘要。文档入口与友情链接由配置决定，点击文章入口后请求文章详情。 */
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
    "/api/v1/projects/lepid-eye/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 返回项目介绍和当前会话的展示权限。访客可访问。 */
        get: operations["getLepidEyeOverview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/lepid-eye/records": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description 仅 creator。新增事务或计划，或者按 ID 编辑、删除已有记录。 */
        post: operations["writeLepidEyeRecord"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/lepid-eye/timeline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 北京时间的连续 21 天。省略 start 时以今天为中心，同时返回当前权限可见的大类。 */
        get: operations["getLepidEyeTimeline"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/lepid-eye/plans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 按当前状态、开始日期和 ID 排序，每页 20 条。 */
        get: operations["listLepidEyePlans"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/lepid-eye/statistics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getLepidEyeStatistics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/lepid-eye/picker": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 仅 creator。筛选条件取交集，每页合计最多 20 条。expand 可重复传入需要展开非活跃计划的大类。 */
        get: operations["listLepidEyeEditableRecords"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/lepid-eye/editor": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description 仅 creator。新增时省略 id，编辑时返回指定记录和完整计划节点。 */
        get: operations["getLepidEyeEditor"];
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
                    items: {
                        title: string;
                        href: string;
                        avatar: string;
                        avatarAlt: string;
                    }[];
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
            /** @description 当前项目账号的稳定标识 */
            id: string;
            /** @description 实际登录账号，作为字符串原样处理 */
            account: string;
            /**
             * Format: date-time
             * @description 账号截止时间，长期账号为空
             */
            expiresAt: string | null;
        };
        Overview: {
            /** @description Markdown 项目介绍 */
            description: string;
            viewerName: string | null;
            /** @enum {string} */
            accessLevel: "low" | "medium" | "high" | "creator";
            permissionMatrix: {
                level: string;
                access: string;
                description?: string;
            }[];
        };
        /** @enum {string} */
        Status: "primary" | "active" | "inactive" | "abandoned" | "done";
        PlanNode: {
            title: string;
            /** Format: date */
            node_date: string;
            status: components["schemas"]["Status"];
            progress_value: number;
            note?: string | null;
            sort_order?: number;
        };
        /** @description 新增时填写大类、小类和名称。事务新增还需开始时间、结束时间和性质。计划新增还需开始日期，计划新增和编辑均需提交完整节点列表。 */
        RecordPayload: {
            major_category?: string;
            minor_category?: string;
            task_name?: string;
            permission_level?: number;
            color?: string;
            note?: string;
            /** @description 北京时间 YYYY-MM-DD HH:mm:ss */
            start_at?: string;
            /** @description 北京时间 YYYY-MM-DD HH:mm:ss */
            end_at?: string;
            nature?: string;
            repeat_type?: string;
            /** Format: date */
            repeat_until?: string | null;
            /** Format: date */
            start_date?: string;
            /** Format: date */
            expected_due_date?: string | null;
            nodes?: components["schemas"]["PlanNode"][];
        };
        RecordWrite: {
            /** @enum {string} */
            entity: "event" | "plan";
            /** @constant */
            action: "create";
            payload: components["schemas"]["RecordPayload"];
        } | {
            /** @enum {string} */
            entity: "event" | "plan";
            /** @constant */
            action: "update";
            id: number;
            payload: components["schemas"]["RecordPayload"];
        } | {
            /** @enum {string} */
            entity: "event" | "plan";
            /** @constant */
            action: "delete";
            id: number;
        };
        TimelineTask: {
            id: string;
            sourceId: number;
            startMinuteInDay: number;
            endMinuteInDay: number;
            nature: string;
            color: string | null;
            label: string;
            note: string | null;
            majorCategory: string;
            minorCategory: string;
            originalStart: string;
            originalEnd: string;
        };
        Timeline: {
            categories?: string[];
            /** Format: date */
            previous: string;
            /** Format: date */
            next: string;
            days: {
                /** Format: date */
                date: string;
                tasks: components["schemas"]["TimelineTask"][];
            }[];
        };
        Plan: {
            id: number;
            currentStatus: components["schemas"]["Status"];
            progress: number;
            completedAt: string | null;
            /** Format: date */
            startDate: string;
            expectedDueDate: string | null;
            color: string | null;
            displayMajor: string;
            displayMinor: string;
            displayTaskName: string;
            displayNote: string | null;
            segments: {
                /** Format: date */
                start: string;
                /** Format: date */
                end: string;
                first: boolean;
                status: components["schemas"]["Status"];
                progress: number;
            }[];
        };
        PlanPage: {
            categories: string[];
            hasMore: boolean;
            items: components["schemas"]["Plan"][];
        };
        Statistics: {
            pieSegments: {
                label: string;
                value: number;
                color: string | null;
            }[];
            planStats: {
                started: number;
                completed: number;
                remaining: number;
            };
        };
        RecordSummary: {
            id: number;
            major_category: string;
            minor_category: string;
            task_name: string;
            start_at?: string;
            end_at?: string;
            nature?: string;
            repeat_type?: string;
            /** Format: date */
            start_date?: string;
            current_status?: components["schemas"]["Status"];
        };
        Picker: {
            majors: string[];
            hasMore: boolean;
            groups: {
                label: string;
                count: number;
                records: components["schemas"]["RecordSummary"][];
            }[];
        };
        Editor: {
            record: null | (components["schemas"]["RecordSummary"] & {
                note?: string | null;
                color?: string | null;
                permission_level?: number;
                repeat_until?: string | null;
                expected_due_date?: string | null;
                completed_at?: string | null;
                current_progress?: number;
                nodes?: components["schemas"]["PlanNode"][];
            });
            catalog: {
                major_category: string;
                minor_category: string;
            }[];
            presets: {
                major_category: string;
                minor_category: string;
                task_name: string;
                nature: string;
                repeat_type: string;
                repeat_until: string | null;
                permission_level: number;
                color: string | null;
                note: string | null;
            }[];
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
            header?: {
                /** @description 传 1 将服务端现有截止时间写回 Cookie。读取本身不会延长会话。 */
                "X-Sync-Expiry"?: "1";
            };
            path: {
                /** @description 当前登录的项目，各自校验账号并维护独立 Cookie。 */
                project: "lepidEye" | "aether";
            };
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
            path: {
                /** @description 当前登录的项目，各自校验账号并维护独立 Cookie。 */
                project: "lepidEye" | "aether";
            };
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
            /** @description 请求来源无效 */
            403: {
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
            path: {
                /** @description 当前登录的项目，各自校验账号并维护独立 Cookie。 */
                project: "lepidEye" | "aether";
            };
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
            /** @description 请求来源无效 */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getAetherManual: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                manual: "user" | "creator";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 手册正文 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        title: string;
                        content: string;
                        /** @constant */
                        format: "markdown";
                    };
                };
            };
            /** @description 手册暂未发布 */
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
    issueAetherTicket: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 车票已签发 */
            201: {
                headers: {
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        account: string;
                        /** Format: password */
                        password: string;
                        /** Format: date-time */
                        expiresAt: string;
                    };
                };
            };
            /** @description 来源无效 */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 当前浏览器已登录 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 领取过于频繁 */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 签发服务暂时不可用 */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    issuePermanentAetherTicket: {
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
                    /** @description 天境乘客昵称，在天境内唯一 */
                    nickname: string;
                    /** Format: password */
                    password: string;
                };
            };
        };
        responses: {
            /** @description 永久车票已签发并建立天境会话 */
            201: {
                headers: {
                    "Set-Cookie"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        account: string;
                        expiresAt: null;
                    };
                };
            };
            /** @description 账号格式、密码或请求参数有误 */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 来源无效 */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 天境账号或昵称已被占用，或当前浏览器已登录天境 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 领取过于频繁 */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 签发服务暂时不可用 */
            503: {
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
    getLepidEyeOverview: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 项目介绍、登录者账号和权限矩阵。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Overview"];
                };
            };
            /** @description 身份服务或项目介绍不可用。 */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    writeLepidEyeRecord: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecordWrite"];
            };
        };
        responses: {
            /** @description 返回受影响的记录。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        entity: "event" | "plan";
                        id: number;
                        /** @enum {string} */
                        action?: "update" | "delete";
                    };
                };
            };
            /** @description 400 参数无效，401 需要登录，403 来源无效或权限不足，503 身份服务不可用。 */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getLepidEyeTimeline: {
        parameters: {
            query?: {
                start?: string;
                /** @description 显示的大类名，留空表示全部 */
                category?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 每日事务已按重复规则展开，并在午夜拆分。previous 和 next 可直接作为相邻窗口的 start。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Timeline"];
                };
            };
            /** @description 参数无效、身份服务不可用，或业务查询失败。 */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listLepidEyePlans: {
        parameters: {
            query?: {
                /** @description 显示的大类名，留空表示全部 */
                category?: string;
                status?: components["schemas"]["Status"][];
                page?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 匹配的计划及其轨道阶段。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanPage"];
                };
            };
            /** @description 参数无效、身份服务不可用，或业务查询失败。 */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getLepidEyeStatistics: {
        parameters: {
            query?: {
                days?: 1 | 7 | 15 | 30;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 以服务端北京时间为截止点的滚动周期统计。空白扇区的 color 为 null。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Statistics"];
                };
            };
            /** @description 参数无效、身份服务不可用，或业务查询失败。 */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listLepidEyeEditableRecords: {
        parameters: {
            query: {
                entity: "event" | "plan";
                page?: number;
                sort?: "nearest" | "latest" | "earliest" | "name";
                keyword?: string[];
                major?: string[];
                status?: string[];
                permission?: string[];
                nature?: string[];
                repeat?: string[];
                after?: string[];
                before?: string[];
                expand?: string[];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 返回可选择的大类、分组总数和本页摘要。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Picker"];
                };
            };
            /** @description 401 需要登录，403 需要编辑权限，400 查询无效，404 记录不存在，5xx 服务不可用。 */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getLepidEyeEditor: {
        parameters: {
            query: {
                entity: "event" | "plan";
                id?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 表单所需的分类、前后 14 天内各事务名称的最新预设，以及当前记录。 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Editor"];
                };
            };
            /** @description 401 需要登录，403 需要编辑权限，400 查询无效，404 记录不存在，5xx 服务不可用。 */
            default: {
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
