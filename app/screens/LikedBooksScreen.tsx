import { ComponentType, FC, useCallback, useEffect, useMemo, useState } from "react"
import {
  AccessibilityProps,
  ActivityIndicator,
  FlatList,
  Image,
  ImageStyle,
  Platform,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from "react-native"
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated"

import { Button, type ButtonAccessoryProps } from "@/components/Button"
import { Card } from "@/components/Card"
import { EmptyState } from "@/components/EmptyState"
import { Icon } from "@/components/Icon"
import { Screen } from "@/components/Screen"
import { Text } from "@/components/Text"
import { Switch } from "@/components/Toggle/Switch"
import { useBooks, useBook } from "@/context/BookContext"
import { isRTL } from "@/i18n"
import { translate } from "@/i18n/translate"
import { DemoTabScreenProps } from "@/navigators/DemoNavigator"
import type { BookItem } from "@/services/api/types"
import { useAppTheme } from "@/theme/context"
import { $styles } from "@/theme/styles"
import type { ThemedStyle } from "@/theme/types"
import { delay } from "@/utils/delay"

const ICON_SIZE = 14

export const LikedBooksScreen: FC<DemoTabScreenProps<"LikedBooks">> = (_props) => {
  const { themed } = useAppTheme()
  const {
    totalBooks,
    totalLiked,
    booksForList,
    fetchBooks,
    likedOnly,
    toggleLikedOnly,
    toggleLike,
  } = useBooks()

  const [refreshing, setRefreshing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // initially, kick off a background refresh without the refreshing UI
  useEffect(() => {
    ;(async function load() {
      setIsLoading(true)
      await fetchBooks()
      setIsLoading(false)
    })()
  }, [fetchBooks])

  // simulate a longer refresh, if the refresh is too fast for UX
  async function manualRefresh() {
    setRefreshing(true)
    await Promise.allSettled([fetchBooks(), delay(750)])
    setRefreshing(false)
  }

  return (
    <Screen preset="fixed" safeAreaEdges={["top"]} contentContainerStyle={$styles.flex1}>
      <FlatList<BookItem>
        contentContainerStyle={themed([$styles.container, $listContentContainer])}
        data={booksForList}
        extraData={totalBooks + totalLiked}
        refreshing={refreshing}
        onRefresh={manualRefresh}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator />
          ) : (
            <EmptyState
              preset="generic"
              style={themed($emptyState)}
              heading={likedOnly ? "No Liked Books" : "No Books Found"}
              content={
                likedOnly
                  ? "You haven't liked any books yet. Start exploring and like your favorites!"
                  : "Unable to load books. Pull to refresh."
              }
              button={likedOnly ? "" : undefined}
              buttonOnPress={manualRefresh}
              imageStyle={$emptyStateImage}
              ImageProps={{ resizeMode: "contain" }}
            />
          )
        }
        ListHeaderComponent={
          <View style={themed($heading)}>
            <Text preset="heading" text="Books" />
            {(likedOnly || booksForList.length > 0) && (
              <View style={themed($toggle)}>
                <Switch
                  value={likedOnly}
                  onValueChange={() => toggleLikedOnly()}
                  label="Only Show Liked"
                  labelPosition="left"
                  labelStyle={$labelStyle}
                  accessibilityLabel="Toggle liked books filter"
                />
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => <BookCard book={item} onPressLike={() => toggleLike(item)} />}
      />
    </Screen>
  )
}

const BookCard = ({ book, onPressLike }: { book: BookItem; onPressLike: () => void }) => {
  const {
    theme: { colors },
    themed,
  } = useAppTheme()
  const { isLiked, datePublished, pageInfo } = useBook(book)

  const liked = useSharedValue(isLiked ? 1 : 0)

  // Grey heart
  const animatedLikeButtonStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(liked.value, [0, 1], [1, 0], Extrapolation.EXTEND),
        },
      ],
      opacity: interpolate(liked.value, [0, 1], [1, 0], Extrapolation.CLAMP),
    }
  })

  // Pink heart
  const animatedUnlikeButtonStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: liked.value,
        },
      ],
      opacity: liked.value,
    }
  })

  const handlePressLike = useCallback(() => {
    onPressLike()
    liked.value = withSpring(liked.value ? 0 : 1)
  }, [liked, onPressLike])

  /**
   * Android has a "longpress" accessibility action. iOS does not, so we just have to use a hint.
   * @see https://reactnative.dev/docs/accessibility#accessibilityactions
   */
  const accessibilityHintProps = useMemo(
    () =>
      Platform.select<AccessibilityProps>({
        ios: {
          accessibilityLabel: book.title,
          accessibilityHint: `Double tap to ${isLiked ? "unlike" : "like"} this book`,
        },
        android: {
          accessibilityLabel: book.title,
          accessibilityActions: [
            {
              name: "longpress",
              label: "Like book",
            },
          ],
          onAccessibilityAction: ({ nativeEvent }) => {
            if (nativeEvent.actionName === "longpress") {
              handlePressLike()
            }
          },
        },
      }),
    [book.title, handlePressLike, isLiked],
  )

  const ButtonLeftAccessory: ComponentType<ButtonAccessoryProps> = useMemo(
    () =>
      function ButtonLeftAccessory() {
        return (
          <View>
            <Animated.View
              style={[
                $styles.row,
                themed($iconContainer),
                StyleSheet.absoluteFill,
                animatedLikeButtonStyles,
              ]}
            >
              <Icon
                icon="heart"
                size={ICON_SIZE}
                color={colors.palette.neutral800} // dark grey
              />
            </Animated.View>
            <Animated.View
              style={[$styles.row, themed($iconContainer), animatedUnlikeButtonStyles]}
            >
              <Icon
                icon="heart"
                size={ICON_SIZE}
                color={colors.palette.primary400} // pink
              />
            </Animated.View>
          </View>
        )
      },
    [animatedLikeButtonStyles, animatedUnlikeButtonStyles, colors, themed],
  )

  return (
    <Card
      style={themed($item)}
      verticalAlignment="force-footer-bottom"
      onLongPress={handlePressLike}
      HeadingComponent={
        <View style={[$styles.row, themed($metadata)]}>
          <Text style={themed($metadataText)} size="xxs" accessibilityLabel={datePublished.accessibilityLabel}>
            {datePublished.textLabel}
          </Text>
          <Text style={themed($metadataText)} size="xxs" accessibilityLabel={pageInfo.accessibilityLabel}>
            {pageInfo.textLabel}
          </Text>
        </View>
      }
      content={`${book.title} by ${book.author}`}
      {...accessibilityHintProps}
      RightComponent={
        book.thumbnail ? (
          <Image
            source={{ uri: book.thumbnail }}
            style={themed($itemThumbnail)}
            defaultSource={require("@assets/images/logo.png")}
          />
        ) : undefined
      }
      FooterComponent={
        <Button
          onPress={handlePressLike}
          onLongPress={handlePressLike}
          style={themed([$likeButton, isLiked && $unlikeButton])}
          accessibilityLabel={isLiked ? "Unlike this book" : "Like this book"}
          LeftAccessory={ButtonLeftAccessory}
        >
          <Text size="xxs" weight="medium" text={isLiked ? "Liked" : "Like"} />
        </Button>
      }
    />
  )
}

// #region Styles
const $listContentContainer: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  paddingHorizontal: spacing.lg,
  paddingTop: spacing.lg + spacing.xl,
  paddingBottom: spacing.lg,
})

const $heading: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginBottom: spacing.md,
})

const $item: ThemedStyle<ViewStyle> = ({ colors, spacing }) => ({
  padding: spacing.md,
  marginTop: spacing.md,
  minHeight: 120,
  backgroundColor: colors.palette.neutral100,
})

const $itemThumbnail: ThemedStyle<ImageStyle> = ({ spacing }) => ({
  marginTop: spacing.sm,
  borderRadius: 8,
  alignSelf: "flex-start",
  width: 60,
  height: 90,
})

const $toggle: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginTop: spacing.md,
})

const $labelStyle: TextStyle = {
  textAlign: "left",
}

const $iconContainer: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  height: ICON_SIZE,
  width: ICON_SIZE,
  marginEnd: spacing.sm,
})

const $metadata: ThemedStyle<TextStyle> = ({ colors, spacing }) => ({
  color: colors.textDim,
  marginTop: spacing.xs,
})

const $metadataText: ThemedStyle<TextStyle> = ({ colors, spacing }) => ({
  color: colors.textDim,
  marginEnd: spacing.md,
  marginBottom: spacing.xs,
})

const $likeButton: ThemedStyle<ViewStyle> = ({ colors, spacing }) => ({
  borderRadius: 17,
  marginTop: spacing.md,
  justifyContent: "flex-start",
  backgroundColor: colors.palette.neutral300,
  borderColor: colors.palette.neutral300,
  paddingHorizontal: spacing.md,
  paddingTop: spacing.xxxs,
  paddingBottom: 0,
  minHeight: 32,
  alignSelf: "flex-start",
})

const $unlikeButton: ThemedStyle<ViewStyle> = ({ colors }) => ({
  borderColor: colors.palette.primary100,
  backgroundColor: colors.palette.primary100,
})

const $emptyState: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  marginTop: spacing.xxl,
})

const $emptyStateImage: ImageStyle = {
  transform: [{ scaleX: isRTL ? -1 : 1 }],
}
// #endregion
