# Shadow Path

Портретная iOS walking RPG: реальные шаги из HealthKit превращаются в движение
героя по мрачному фэнтезийному миру.

## Стек

- React 19 + TypeScript + Vite;
- Capacitor 8;
- iOS 15+;
- локальное сохранение через Capacitor Preferences.

## Разработка

```bash
npm install
npm test
npm run lint
npm run build
npx cap sync ios
```

iOS-проект: `ios/App/App.xcodeproj`. Игра остаётся строго портретной.

Текущий контекст и ближайшая работа находятся в `docs/PROJECT_HANDOFF.md`.
Постоянные правила — в `docs/GAME_DESIGN.md`; цели версий — в `ROADMAP.md`.
