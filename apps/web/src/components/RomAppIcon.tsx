// The production icon for Opera, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/opera-web-apple-touch-180.png";

export function T3AppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
