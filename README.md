# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# Live streaming

Live video uses WebRTC peer-to-peer connections. The backend REST API relays connection
signaling; it does not relay or store video. The host must keep the live page open with
camera permission granted while viewers are connected.

Set `VITE_WEBRTC_ICE_SERVERS` to a JSON array when deploying, including TURN credentials
for networks where direct peer connections are blocked. For example:

```env
VITE_WEBRTC_ICE_SERVERS=[{"urls":"stun:stun.example.com:3478"},{"urls":"turn:turn.example.com:3478","username":"user","credential":"password"}]
```

Use a TURN service for reliable connections across restrictive NATs and mobile networks.
The default config uses a public STUN server and may not connect on every network. Since
media is peer-to-peer, host upload bandwidth grows with the number of viewers.
