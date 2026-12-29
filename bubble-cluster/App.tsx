import { BubbleCluster } from "./BubbleCluster";
import { items, mascot } from "./items";

export default function App() {
  return <BubbleCluster items={items} mascot={mascot} onSelect={(id) => console.log("open", id)} />;
}
