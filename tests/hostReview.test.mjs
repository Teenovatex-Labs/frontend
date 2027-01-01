import {test} from "node:test";
import assert from "node:assert/strict";
import {agenda, score, matchesGuest} from "../src/lib/hostReview.ts";
test("review includes unmatched active guests only",()=>{
  for(const status of ["pending","waitlisted","invited","approved"]) {
    assert.ok(matchesGuest({status}, "review"));
    assert.ok(!matchesGuest({status,is_teenovator:true}, "review"));
  }
  assert.ok(!matchesGuest({status:"declined"}, "review"));
});
test("attendance only counts confirmed guests",()=>{
  assert.ok(matchesGuest({status:"approved"}, "expected"));
  assert.ok(!matchesGuest({status:"pending"}, "expected"));
  assert.ok(matchesGuest({status:"approved",checked_in_at:"now"}, "arrived"));
});
test("require three complete scores",()=>{
  assert.equal(score([5,4,5]),14);
  for(const x of [[2,1],[1,2,6],[0,5,5],[1.5,3,3]]) assert.equal(score(x),null);
});
test("schedule accounts for gaps and midnight",()=>{
  assert.deepEqual(agenda("23:56",2,4,1),["23:56–00:00 (+1d)","00:01 (+1d)–00:05 (+1d)"]);
  assert.deepEqual(agenda("24:00",2,4,1),[]);
  assert.deepEqual(agenda("10:00",2,-1,0),[]);
});
import {guestStats,entryChecks} from "../src/lib/hostReview.ts";
test("day boundaries use event timezone and ignore missing ratings",()=>{
 const stats=guestStats([{status:"approved",created_at:"2027-01-01T23:10:00Z",feedback_rating:4},{status:"approved",checked_in_at:"yes"}],"Africa/Lagos");
 assert.deepEqual(stats.days,[["2027-01-02",1]]);
 assert.equal(stats.average,"4.0");assert.equal(stats.attendance,"50%");
 assert.equal(guestStats([],"UTC").attendance,"—");
});
test("entry checks match required links and team size",()=>{
 const entry={title:"Test",description:"Test the brief in more than 20 chars",proof:"A demo",project_url:"https://example.org",repo_url:"",demo_url:"",teammates:""};
 assert.deepEqual(entryChecks(entry,{}),[]);
 assert.equal(entryChecks({...entry,teammates:"a@b.co,A@b.co"},{require_demo:true,require_repo:true}).length,4);
 assert.equal(entryChecks({...entry,project_url:"http://example.org"},{}).length,1);
});

import { membershipSummary, rehearsal, draftFields, readHistory, reminder } from "../src/lib/hostReview.ts";
test("membership review splits active mismatches by status",()=>{
  assert.deepEqual(membershipSummary([{status:"approved"},{status:"pending",is_teenovator:true},{status:"cancelled"},{status:"invited"}]),[{status:"approved",count:1},{status:"invited",count:1}]);
});
test("rehearsal respects release, audience and cutoff",()=>{
  const f={kind:"challenge",starts:"2027-01-01T00:00",submission_deadline:"2027-01-06T23:59",launch_locked:true,submission_mode:"internal",audience:"teenovators",hide_location:true};
  assert.equal(rehearsal(f,"2026-12-31T23:59")[0][1],"Waiting for launch");
  const launch=rehearsal(f,f.starts);
  assert.match(launch[0][1],/Ticket submission/);
  assert.match(launch[1][1],/private location/);
  assert.match(launch[3][1],/Membership required/);
  assert.equal(rehearsal(f,f.submission_deadline)[0][1],"Entries closed");
});
test("drafts discard extra keys and tolerate damaged storage",()=>{
  const fields={title:"A",description:"B",project_url:"",repo_url:"",demo_url:""};
  const full={...fields,proof:"private",teammates:"private",launch_code:"private"};
  assert.deepEqual(draftFields(full),fields);
  assert.deepEqual(readHistory("oops"),[]);
  assert.deepEqual(readHistory(JSON.stringify(Array(4).fill({at:1,fields:full}))),Array(3).fill({at:1,fields}));
});
test("calendar exports preserve the Lagos cutoff in UTC and prevent extra lines",()=>{
  const ics=reminder("test\r\nATTENDEE:private","deadline","2027-01-06T23:59:00+01:00");
  assert.match(ics,/DTSTART:20270106T225900Z/);
  assert.match(ics,/TRIGGER:-PT1H/);
  assert.ok(!ics.includes("\nATTENDEE:"));
});
