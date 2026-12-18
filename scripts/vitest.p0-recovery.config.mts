import base from './vitest.camera.config.mts';
export default {...base,test:{...base.test,include:['lib/__tests__/awaitingCredits.test.ts','lib/__tests__/checkout-success.test.tsx','lib/__tests__/topup-asl.test.tsx']}};
