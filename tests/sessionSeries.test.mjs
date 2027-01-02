import test from "node:test";
import assert from "node:assert/strict";
import { repeatDates } from "../src/lib/sessionSeries.ts";
test("series keeps wall time across month and DST boundaries with exceptions",()=>{
  assert.deepEqual(repeatDates("2027-03-07T12:30",5,7,"2027-03-14, 2027-03-28"),["2027-03-07T12:30","2027-03-21T12:30","2027-04-04T12:30"]);
  assert.deepEqual(repeatDates("2027-03-07T12:30",53,7,""),[]);
});
