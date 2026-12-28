import { BubbleCluster } from "./BubbleCluster";
import { items } from "./items";

export default function App() {
  return <BubbleCluster items={items} onSelect={(id) => console.log("open", id)} />;
}
