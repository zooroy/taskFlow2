# taskFlow

只有擁有者一個人使用的簡易任務管理工具。

## 登入設定

taskFlow 只有一組帳號，帳號和密碼雜湊放在環境變數，不使用資料庫。

1. 複製範例設定：`cp .env.example .env.local`
2. 產生密碼雜湊：`npm run hash-password`，輸入兩次密碼（不會顯示在畫面上），把印出的 `AUTH_PASSWORD_HASH=...` 這一行貼進 `.env.local`
3. 產生 session 金鑰：`openssl rand -base64 32`，填入 `SESSION_SECRET`
4. 填入 `AUTH_USERNAME`，然後重新啟動 `npm run dev`

三個變數缺少任何一個都無法登入。登入沒有次數限制，請使用夠長且隨機的密碼。更換 `SESSION_SECRET` 會讓所有已登入的 session 失效。

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
