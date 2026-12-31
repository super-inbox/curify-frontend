import { expect, it } from "vitest";
import { audible, picture, framing } from "../asl-input";
it("ignores silence and isolated clicks", () => {
  expect(audible(new Float32Array(16000),16000)).toBe(false);
  expect(audible(new Float32Array(16000).fill(.1,0,1600),16000)).toBe(false);
  expect(audible(new Float32Array(16000).fill(.1),16000)).toBe(true);
});
it("keeps missing evidence inconclusive", () => {
  expect(picture([],0,0)).toEqual({});
});
it("distinguishes a dark still from visible movement", () => {
  expect(picture([[5],[5],[5]],160,90)).toEqual({dark:true,still:true,small:true});
  expect(picture([[50],[90],[120]],640,480)).toEqual({dark:false,still:false,small:false});
});

it("requires consistent evidence and skips ambiguous group framing", () => {
  const face = {boundingBox:{height:60}};
  expect(framing([],1080)).toEqual({});
  expect(framing([[],[],[],[]],1080)).toEqual({faceMissing:true});
  expect(framing([[face],[face],[],[face]],1080)).toEqual({distant:true});
  expect(framing([[face],[face],[face,face],[face]],1080)).toEqual({});
  expect(framing([[face],[face],[face],[face]],360)).toEqual({});
});
