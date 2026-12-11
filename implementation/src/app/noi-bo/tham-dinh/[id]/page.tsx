// SCR-11 Thẩm định hồ sơ
import { Suspense } from "react";
import { Case } from "./case";

export default function Page({ params }: PageProps<"/noi-bo/tham-dinh/[id]">) {
  return (
    <Suspense>
      {params.then(({ id }) => <Case id={id} />)}
    </Suspense>
  );
}
