import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ExpiryDateField } from '@/components/inventory/ExpiryDateField';
import { useTabBarBottomOffset } from '@/components/layout';
import { MoreDetailHeader } from '@/components/more';
import {
  useArchivePermit,
  useSavePermit,
  useStorePermits,
} from '@/hooks/useStorePermits';
import { isValidIsoDate } from '@/lib/expiry';
import { DEFAULT_REMIND_DAYS } from '@/database/storePermits';
import type { StorePermit } from '@/types/storePermits.types';
import { withProf } from '@/utils/perf';

const REMIND_CHOICES = [7, 14, 30, 60] as const;
const PRESET_KEYS = ['dti', 'barangay', 'mayor', 'bir', 'sanitary', 'fire'] as const;
const INPUT_CLASS =
  'bg-paper-100 border border-ink-200 rounded-xl px-3 py-2.5 text-ink-900 text-sm font-stack-sans';
const CHIP_CLASS =
  'min-h-[44px] px-4 rounded-full border items-center justify-center active:opacity-80';

const goBack = () =>
  router.canGoBack() ? router.back() : router.replace('/settings/permits');

function FormBody({
  permit,
  presetName,
}: {
  permit: StorePermit | null;
  presetName: string;
}) {
  const { t } = useTranslation('permits');
  const bottomOffset = useTabBarBottomOffset();
  const save = useSavePermit();
  const archive = useArchivePermit();

  const [name, setName] = useState(permit?.name ?? presetName);
  const [number, setNumber] = useState(permit?.permitNumber ?? '');
  const [expiry, setExpiry] = useState(permit?.expiresOn ?? '');
  const [remind, setRemind] = useState(
    permit?.remindDaysBefore ?? DEFAULT_REMIND_DAYS,
  );
  const [newPhotoUri, setNewPhotoUri] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [failed, setFailed] = useState(false);

  const savedPhotoUri =
    permit?.photoPath && !removePhoto
      ? new File(Paths.document, permit.photoPath).uri
      : null;
  const photoUri = newPhotoUri ?? savedPhotoUri;
  const invalidDate = expiry !== '' && !isValidIsoDate(expiry);
  const canSave = name.trim() !== '' && !invalidDate && !save.isPending;

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setNewPhotoUri(result.assets[0].uri);
      setRemovePhoto(false);
    }
  };

  const clearPhoto = () => {
    setNewPhotoUri(null);
    setRemovePhoto(true);
  };

  const onSave = async () => {
    setFailed(false);
    try {
      await save.mutateAsync({
        id: permit?.id,
        input: {
          name,
          permitNumber: number,
          expiresOn: expiry || null,
          remindDaysBefore: remind,
        },
        newPhotoUri,
        oldPhotoPath: permit?.photoPath,
        removePhoto,
      });
      goBack();
    } catch {
      setFailed(true);
    }
  };

  const onRemove = () => {
    if (!permit) return;
    Alert.alert(t('removeConfirmTitle'), t('removeConfirmBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('remove'),
        style: 'destructive',
        onPress: () => {
          void archive.mutateAsync(permit).then(goBack);
        },
      },
    ]);
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ paddingBottom: bottomOffset + 24 }}
    >
      <View className="px-4 pt-3 gap-y-5">
        <View>
          <StyledText variant="regular" className="text-ink-500 text-xs mb-1">
            {t('nameLabel')}
          </StyledText>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('namePlaceholder')}
            placeholderTextColor="#A89F90"
            accessibilityLabel={t('nameLabel')}
            className={INPUT_CLASS}
          />
        </View>

        <View>
          <StyledText variant="regular" className="text-ink-500 text-xs mb-1">
            {t('numberLabel')}
          </StyledText>
          <TextInput
            value={number}
            onChangeText={setNumber}
            autoCapitalize="characters"
            accessibilityLabel={t('numberLabel')}
            placeholderTextColor="#A89F90"
            className={INPUT_CLASS}
          />
        </View>

        <ExpiryDateField value={expiry} onChange={setExpiry} />

        <View>
          <StyledText variant="regular" className="text-ink-500 text-xs mb-2">
            {t('remindLabel')}
          </StyledText>
          <View className="flex-row flex-wrap gap-2">
            {REMIND_CHOICES.map((days) => {
              const active = remind === days;
              return (
                <Pressable
                  key={days}
                  onPress={() => setRemind(days)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${t('remindLabel')}: ${t('remindDays', { count: days })}`}
                  className={`${CHIP_CLASS} ${
                    active
                      ? 'bg-cinnamon-500 border-cinnamon-500'
                      : 'bg-paper-50 border-ink-200'
                  }`}
                >
                  <StyledText
                    variant="semibold"
                    className={`text-sm ${active ? 'text-paper-50' : 'text-ink-700'}`}
                  >
                    {t('remindDays', { count: days })}
                  </StyledText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <StyledText variant="regular" className="text-ink-500 text-xs mb-2">
            {t('photoLabel')}
          </StyledText>
          {photoUri ? (
            <Image
              source={{ uri: photoUri }}
              accessibilityLabel={t('photoAlt')}
              resizeMode="cover"
              className="w-full h-48 rounded-xl border border-paper-300 mb-2"
            />
          ) : null}
          <View className="flex-row flex-wrap gap-2">
            <Pressable
              onPress={pickPhoto}
              accessibilityRole="button"
              className={`${CHIP_CLASS} bg-paper-50 border-ink-200`}
            >
              <StyledText variant="semibold" className="text-sm text-ink-700">
                {photoUri ? t('photoReplace') : t('photoPick')}
              </StyledText>
            </Pressable>
            {photoUri ? (
              <Pressable
                onPress={clearPhoto}
                accessibilityRole="button"
                className={`${CHIP_CLASS} bg-paper-50 border-ink-200`}
              >
                <StyledText variant="semibold" className="text-sm text-ink-700">
                  {t('photoRemove')}
                </StyledText>
              </Pressable>
            ) : null}
          </View>
        </View>

        {failed ? (
          <StyledText
            variant="medium"
            className="text-semantic-danger text-sm"
            accessibilityRole="alert"
          >
            {t('saveFailed')}
          </StyledText>
        ) : null}

        <Pressable
          onPress={onSave}
          disabled={!canSave}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          className={`min-h-[48px] rounded-xl bg-cinnamon-500 items-center justify-center active:opacity-80 ${
            canSave ? '' : 'opacity-45'
          }`}
        >
          <StyledText variant="extrabold" className="text-paper-50 text-base">
            {save.isPending ? t('saving') : t('save')}
          </StyledText>
        </Pressable>

        {permit ? (
          <Pressable
            onPress={onRemove}
            accessibilityRole="button"
            className="min-h-[48px] rounded-xl border border-semantic-danger items-center justify-center active:opacity-80"
          >
            <StyledText
              variant="semibold"
              className="text-semantic-danger text-base"
            >
              {t('remove')}
            </StyledText>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

function PermitForm() {
  const { t } = useTranslation('permits');
  const { id, preset } = useLocalSearchParams<{ id?: string; preset?: string }>();
  const { data: permits, isLoading } = useStorePermits();
  const permit = id ? (permits?.find((p) => p.id === id) ?? null) : null;
  const presetKey = PRESET_KEYS.find((k) => k === preset);
  const presetName = presetKey ? t(`preset${presetKey[0]!.toUpperCase()}${presetKey.slice(1)}`) : '';

  return (
    <View className="flex-1 bg-paper-200">
      <MoreDetailHeader
        title={id ? t('formEditTitle') : t('formAddTitle')}
        onBack={goBack}
        backAccessibilityLabel={t('title')}
      />
      {isLoading ? (
        <View className="py-16 items-center">
          <ActivityIndicator color="#623418" />
        </View>
      ) : id && !permit ? (
        <View className="px-5 py-16 items-center">
          <StyledText variant="medium" className="text-ink-700">
            {t('notFound')}
          </StyledText>
        </View>
      ) : (
        <FormBody permit={permit} presetName={presetName} />
      )}
    </View>
  );
}

export default withProf(PermitForm, 'settings/permit-form');
