// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import PartialNotice from "../../app/[locale]/_components/AslUnverifiedNotice";
import NoResultNotice from "../../app/[locale]/_components/AslNoResultNotice";
vi.mock("next-intl", () => ({ useTranslations: () => { const t=(key:string)=>key;t.has=()=>false;return t; } }));
vi.mock("../../app/[locale]/_components/CalloutBox", () => ({ default: ({title,children}: {title:string;children:React.ReactNode}) => React.createElement("section",null,React.createElement("h2",null,title),children) }));
afterEach(cleanup);
it("interval review seeks the source time without triggering a new job", () => {
 const seek=vi.fn();render(React.createElement(PartialNotice,{runtimeConfig:{asl_unverified:true,asl_delivery_status:"partial",asl_duration_seconds:30,asl_uncaptioned_intervals:[{start:3,end:7}]},onSeek:seek}));
 fireEvent.click(screen.getByText("Intervals without captions"));fireEvent.click(screen.getByRole("button",{name:"00:03–00:07"}));expect(seek).toHaveBeenCalledTimes(1);expect(seek).toHaveBeenCalledWith(3);
});
it("no-result offers a new upload action rather than automatic retry", () => {
 const upload=vi.fn();render(React.createElement(NoResultNotice,{onUpload:upload}));
 fireEvent.click(screen.getByRole("button",{name:"Upload another video"}));expect(upload).toHaveBeenCalledTimes(1);expect(screen.queryByRole("button",{name:"Try again"})).toBeNull();
});
