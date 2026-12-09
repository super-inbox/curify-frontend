import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { aslDeliveryView, captionTime } from "../aslDelivery";
import { buildFailureView } from "../failureActions";
import en from "../../messages/en/common.json";
import zh from "../../messages/zh/common.json";
import AslUnverifiedNotice from "../../app/[locale]/_components/AslUnverifiedNotice";
import AslNoResultNotice from "../../app/[locale]/_components/AslNoResultNotice";
let language: "en" | "zh" = "en";
vi.mock("next-intl", () => ({ useTranslations: (namespace: string) => {
  const catalog = language === "zh" ? zh : en;
  const messages: Record<string,string> = namespace === "jobWarnings" ? catalog.jobWarnings : catalog.magic.errors;
  const t = (key: string) => messages[key];
  t.has = (key: string) => key in messages;
  return t;
}}));
vi.mock("../../app/[locale]/_components/CalloutBox", () => ({ default: ({title,children,type}: {title:string;children:React.ReactNode;type:string}) => React.createElement("section",{"data-tone":type},React.createElement("h2",null,title),children) }));
const partial = { asl_unverified: true, asl_delivery_status: "partial", asl_duration_seconds: 10,
  asl_uncaptioned_intervals: [{start:3,end:7,reason:"not_captioned"}] };
describe("ASL delivery", () => {
  it("never claims a gap is unreadable signing or an accuracy score", () => {
    expect(aslDeliveryView(partial)).toEqual({partial:true,intervals:[{start:3,end:7}]});
    expect(captionTime(30)).toBe("00:30");expect(captionTime(59.99)).toBe("01:00");expect(captionTime(61.5)).toBe("01:01.5");
  });
  it("filters malformed, nonfinite and outside-video intervals", () => {
    const view=aslDeliveryView({...partial,asl_uncaptioned_intervals:[null,{start:-1,end:2},{start:0,end:Infinity},{start:8,end:20},{start:3,end:7}]});
    expect(view.intervals).toEqual([{start:3,end:7}]);
    expect(aslDeliveryView({...partial,asl_unverified:false}).partial).toBe(false);
  });
  it("does not offer a paid retry or a reroute for an old no-result row", () => {
    const view=buildFailureView({failure_code:"ASL_NEON_NO_RELIABLE_TRANSLATION",retryable:true},()=>false);
    expect(view.isNoResult).toBe(true);expect(view.showRetry).toBe(false);expect(view.showAslOffer).toBe(false);
    expect(buildFailureView({failure_code:"GENERATION_QUOTA_EXHAUSTED",retryable:false},()=>false).isNoResult).toBe(false);
  });
  it("does not blame native-video low confidence on sparse sampling", () => {
    language="en";
    const html=renderToStaticMarkup(React.createElement(AslUnverifiedNotice,{runtimeConfig:{asl_unverified:true,asl_low_confidence:true,asl_recognizer:"neon_native_video",asl_delivery_status:"available"}}));
    expect(html).toContain("Some signing could not be read confidently");expect(html).not.toContain("too long");expect(html).not.toContain("sparsely sampled");
  });
  for (const locale of ["en","zh"] as const) {
    it(`renders partial caption availability and intervals in ${locale}`, () => {
      language=locale;
      const html=renderToStaticMarkup(React.createElement(AslUnverifiedNotice,{runtimeConfig:{...partial,private_model_notes:"PRIVATE_NOTES"}}));
      expect(html).toContain(locale==="zh"?"部分字幕已生成":"Partial captions are ready");
      expect(html).toContain("00:03–00:07");expect(html).not.toContain("PRIVATE_NOTES");expect(html).toContain('data-tone="info"');
    });
    it(`renders no-result as information, without a retry action, in ${locale}`, () => {
      language=locale;
      const html=renderToStaticMarkup(React.createElement(AslNoResultNotice,{onUpload:()=>{}}));
      expect(html).toContain('role="status"');expect(html).toContain(locale==="zh"?"本次未扣除处理积分":"No processing credits were deducted");
      expect(html).not.toContain("text-red");expect(html).not.toContain("Try again");
    });
  }
});
