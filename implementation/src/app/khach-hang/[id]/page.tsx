// SCR-02 đến SCR-09
import { Suspense } from "react";
import { Application } from "./application";

export default function Page({ params }: PageProps<"/khach-hang/[id]">) {
  return (
    <Suspense>
      {params.then(({ id }) => <Application id={id} />)}
    </Suspense>
  );
}
