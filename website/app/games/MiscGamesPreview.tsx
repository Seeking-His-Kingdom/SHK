import { Navigate } from "react-router";
import { HubPage } from "../shared/HubPage";
import { usePreviewLocation } from "../shared/site-map/current";
import { previews } from "./previews";
import { ColorPage } from "./ColorPage";
import { creationScenes } from "./colorArt";
import "./bible-color.css";

const cover=creationScenes[6]!.make();

export default function MiscGamesPreview(){
  const {search}=usePreviewLocation();
  const game=previews.color;
  if(new URLSearchParams(search).get("preview")===game.id)return <Navigate replace to={game.url}/>;
  const artwork=<ColorPage purpose="cover" scene={cover} colors={cover.pattern}/>;
  return <HubPage heading="Miscellaneous Games" groups={[{id:"misc-games",items:[{...game,artwork}]}]}/>;
}
