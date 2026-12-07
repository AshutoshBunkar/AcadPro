import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Video } from "lucide-react";
import api, { getErrorMessage } from "../api/axios";
import QueryPanel from "./common/QueryPanel";

const semesters = [1, 2, 3, 4, 5, 6, 7, 8];

export default function ReferenceAudience() {
  const [lectureId, setLectureId] = useState("");
  const [selected, setSelected] = useState([]);
  const list = useQuery({
    queryKey: ["reference-candidates"],
    queryFn: () => api.get("/admin/reference-lectures").then(response => response.data.data),
  });
  const lectures = list.data ?? [];
  const lecture = lectures.find(item => item._id === lectureId);
  const save = useMutation({
    mutationFn: () => api.put("/lecture/" + lectureId + "/reference", { semesters: selected }),
    onSuccess: () => list.refetch(),
  });

  function chooseLecture(id) {
    setLectureId(id);
    setSelected(lectures.find(item => item._id === id)?.referenceSemesters ?? []);
    save.reset();
  }

  return (
    <section aria-labelledby="reference-heading" className="work-panel grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <header className="flex items-start gap-3">
        <span className="rounded-xl bg-nav-subtle p-2.5 text-nav-accent"><Video size={20} aria-hidden="true" /></span>
        <div>
          <h2 id="reference-heading">Lecture sharing</h2>
          <p className="max-w-sm">Give other semesters in the same department access to a published lecture.</p>
        </div>
      </header>
      <div className="min-w-0">
        <QueryPanel query={list}>
          {lectures.length === 0 ? <p className="rounded-xl bg-nav-subtle p-4">No published lectures are available to share yet.</p> : (
            <div className="space-y-4">
              <label className="block text-sm font-semibold">Published lecture
                <select className="mt-2 block w-full truncate rounded-lg border border-nav-line bg-nav-canvas px-3 py-2.5 text-sm font-normal" value={lectureId} disabled={save.isPending} onChange={event => chooseLecture(event.target.value)}>
                  <option value="">Choose a lecture</option>
                  {lectures.map(item => <option key={item._id} value={item._id}>
                    {[item.title, item.department, item.offeringId?.academicYear, item.offeringId?.semester && `Semester ${item.offeringId.semester}`].filter(Boolean).join(" · ")}
                  </option>)}
                </select>
              </label>
              {lecture && <>
                <fieldset disabled={save.isPending}>
                  <legend className="mb-2 text-sm font-semibold">Share with semesters</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {semesters.map(number => <label key={number} className="flex items-center gap-2 rounded-lg border border-nav-line px-3 py-2 text-sm cursor-pointer has-[:checked]:border-nav-accent has-[:checked]:bg-nav-subtle">
                      <input type="checkbox" className="accent-nav-accent" checked={selected.includes(number)} onChange={event => {
                        save.reset();
                        setSelected(event.target.checked ? [...selected, number] : selected.filter(value => value !== number));
                      }} />Sem {number}
                    </label>)}
                  </div>
                </fieldset>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className="rounded-lg bg-nav-accent px-4 py-2 text-sm font-semibold text-nav-canvas disabled:opacity-60" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save access"}</button>
                  {save.isSuccess && <p role="status">Lecture access updated.</p>}
                  {save.isError && <p role="alert">{getErrorMessage(save.error)}</p>}
                </div>
              </>}
            </div>
          )}
        </QueryPanel>
      </div>
    </section>
  );
}
