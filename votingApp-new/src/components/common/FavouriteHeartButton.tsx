import { MaterialIcons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable } from "react-native";

import { APP_PRIMARY } from "../../constants/appTheme";
import { appAlert } from "../../utils/appAlert";
import { getApiErrorMessage } from "../../utils/errorHandler";
import {
  isFavourite,
  useAllFavourites,
  useToggleFavourite,
  type FavouriteKind,
} from "../../services/favouriteService";

type Props = {
  kind: FavouriteKind;
  id: number;
  size?: number;
  className?: string;
};

export function FavouriteHeartButton({ kind, id, size = 22, className }: Props) {
  const favouritesQ = useAllFavourites();
  const toggleMut = useToggleFavourite();
  const active = isFavourite(favouritesQ.data, kind, id);
  const busy = toggleMut.isPending;

  return (
    <Pressable
      onPress={(e) => {
        e?.stopPropagation?.();
        if (busy) return;
        toggleMut.mutate(
          { kind, id, favourited: active },
          {
            onError: (error) => {
              appAlert("Something went wrong", getApiErrorMessage(error));
            },
          },
        );
      }}
      hitSlop={10}
      className={`items-center justify-center rounded-full p-1 active:opacity-80 ${className ?? ""}`}
      accessibilityRole="button"
      accessibilityLabel={active ? "Remove from favourites" : "Add to favourites"}
    >
      {busy ? (
        <ActivityIndicator size="small" color={APP_PRIMARY} />
      ) : (
        <MaterialIcons
          name={active ? "favorite" : "favorite-border"}
          size={size}
          color={active ? "#e11d48" : APP_PRIMARY}
        />
      )}
    </Pressable>
  );
}
