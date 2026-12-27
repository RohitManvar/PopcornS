import type { Metadata } from "next";
import MyList from "./MyList";

export const metadata: Metadata = {
  title: "My list",
  description: "The films you've saved to watch.",
};

export default function Page() {
  return <MyList />;
}
