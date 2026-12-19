import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// 站点地址：GitHub Pages 用户主页仓库（<用户名>.github.io），走根路径无需 base。
export default defineConfig({
  site: 'https://xiaoatgithub.github.io',

  integrations: [
    starlight({
      title: 'BiliNote 开发手记',
      description:
        'AI 应用开发工程师求职作品集：BiliNote 项目开发、本地大模型部署与工程化实践记录。',

      // 第一版以中文为主：中文放在站点根路径，英文预留 /en/ 前缀。
      // 英文页面尚未翻译时，Starlight 会自动回退显示中文内容并给出提示。
      defaultLocale: 'root',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
        en: { label: 'English', lang: 'en' },
      },

      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/XiaoAtGitHub',
        },
      ],

      sidebar: [
        { label: '首页', link: '/' },
        {
          label: 'BiliNote 项目',
          items: [
            { label: '项目概览', link: '/bilinote/' },
            { label: '功能演示', link: '/bilinote/features/' },
            { label: '系统架构', link: '/bilinote/architecture/' },
            { label: '技术栈', link: '/bilinote/tech-stack/' },
          ],
        },
        {
          label: 'AI 模型实践',
          items: [
            { label: '本栏目说明', link: '/ai-models/' },
            { label: 'Qwen 本地部署', link: '/ai-models/qwen-local/' },
            { label: 'GGUF 量化', link: '/ai-models/gguf/' },
            { label: 'LM Studio', link: '/ai-models/lm-studio/' },
            { label: '云端模型 API', link: '/ai-models/cloud-api/' },
          ],
        },
        {
          label: '开发实战',
          items: [
            { label: '本栏目说明', link: '/development/' },
            { label: 'faster-whisper', link: '/development/faster-whisper/' },
            { label: 'FFmpeg', link: '/development/ffmpeg/' },
            { label: '后端服务与接口', link: '/development/fastapi/' },
            { label: 'AI 编程工作流', link: '/development/ai-workflow/' },
          ],
        },
        {
          label: '踩坑记录',
          items: [
            { label: '本栏目说明', link: '/troubleshooting/' },
            { label: '重新走一遍：新旧结论对照', link: '/troubleshooting/retest-audit/' },
            { label: '问题清单', link: '/troubleshooting/issues/' },
          ],
        },
        {
          label: '工程化部署',
          items: [
            { label: '本栏目说明', link: '/deployment/' },
            { label: '完整部署实录', link: '/deployment/full-walkthrough/' },
            { label: 'Docker Compose', link: '/deployment/docker-compose/' },
            { label: 'Nginx', link: '/deployment/nginx/' },
            { label: '任务持久化', link: '/deployment/task-persistence/' },
          ],
        },
        { label: '关于我', link: '/about/' },
      ],

      // 文章页「编辑此页」链接：直接跳到 GitHub 网页编辑器，改完提交即自动发布。
      editLink: {
        baseUrl:
          'https://github.com/XiaoAtGitHub/XiaoAtGitHub.github.io/edit/main/',
      },

      // 代码高亮：Expressive Code（基于 Shiki），浅色/深色主题随站点主题切换。
      expressiveCode: {
        themes: ['github-light', 'github-dark'],
      },
    }),
  ],
});
