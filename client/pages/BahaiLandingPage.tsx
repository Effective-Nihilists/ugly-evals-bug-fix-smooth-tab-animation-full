// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import {
  bahaiAssistantImage,
  bahaiFastImage,
  bahaiHeroImage,
  bahaiResearchImage,
} from 'client/assets/images/Images';
import { BigButton } from 'client/common/components/BigButton';
import { BlurViewBackground } from 'client/common/components/BlurViewBackground';
import { IconNormal } from 'client/common/components/IconNormal';
import { Image } from 'client/common/components/Image';
import { MainPage } from 'client/common/components/MainPage';
import { MenuRect, showMenu } from 'client/common/components/Menu';
import { ScrollViewWithPageData } from '../components/ScrollViewWithPageData';

import { PressableOpacity } from 'client/common/components/PressableOpacity';

import { TextNormal } from 'client/common/components/TextNormal';
import { View } from 'client/common/components/View';
import { showLoginPopup } from 'client/common/login/LoginPage';
import { useGlobal } from 'client/common/provider/GlobalContext';
import { useCallback } from 'react';
import { getDomainAppName } from 'shared/AppDomain';
import {
  bookIcon,
  bookmarkIcon,
  calendarIcon,
  globeIcon,
  searchIcon,
  sparklesIcon,
  speakerWave3Icon,
} from 'shared/AppIcons';
import { style } from 'shared/DefaultStyle';
import { StringKey } from 'shared/lang/StringTable';
import {
  UserLang,
  userLangFlags,
  userLangLongNames,
  userLangs,
} from 'shared/UserPublic';
import { Pager, ScrollAnimatedView } from 'ugly-app/client';

// Sample scripture passages for the pager
const samplePassages = [
  {
    text: 'The earth is but one country, and mankind its citizens.',
    author: "Bahá'u'lláh",
  },
  {
    text: 'So powerful is the light of unity that it can illuminate the whole earth.',
    author: "Bahá'u'lláh",
  },
  {
    text: 'Let your vision be world-embracing, rather than confined to your own self.',
    author: "Bahá'u'lláh",
  },
  {
    text: 'The best beloved of all things in My sight is Justice.',
    author: "Bahá'u'lláh",
  },
];

export function BahaiLandingPage() {
  const global = useGlobal();
  const domainName = getDomainAppName(global.domainApp);

  return (
    <MainPage
      hideSystemButtons
      hideToolbar
      top={
        <View
          style={{
            alignItems: 'center',
            paddingTop: global.isDesktop ? 12 : 8,
            paddingBottom: global.isDesktop ? 8 : 4,
          }}
        >
          <TextNormal
            text={domainName}
            size={global.isDesktop ? 'extraLargeBold' : 'largeBold'}
            color={'var(--app-primary)'}
            disableLocalization
          />
        </View>
      }
      bottom={<BahaiLandingFooter />}
    >
      <ScrollViewWithPageData pageDataId="bahaiLandingPage">
        <View style={{ ...style.panelView, gap: 32, paddingTop: 0 }}>
          {/* Hero Section */}
          <ScrollAnimatedView animation="fadeIn">
            <View
              style={{
                position: 'relative',
                overflow: 'hidden',
                marginLeft: -16,
                marginRight: -16,
              }}
            >
              <Image
                image={bahaiHeroImage}
                resizeMode="cover"
                displaySize="pageWidth"
                immediate
                style={{
                  width: '100%',
                  height: global.isDesktop ? 400 : 280,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background:
                    'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.7))',
                  justifyContent: 'flex-end',
                  paddingTop: global.isDesktop ? 48 : 24,
                  paddingRight: global.isDesktop ? 48 : 24,
                  paddingBottom: global.isDesktop ? 48 : 24,
                  paddingLeft: global.isDesktop ? 48 : 24,
                  gap: 12,
                }}
              >
                <TextNormal
                  stringKey="bahaiLandingHeroTitle"
                  size={
                    global.isDesktop ? 'extraExtraLargeBold' : 'extraLargeBold'
                  }
                  color="white"
                  shadow
                />
                <TextNormal
                  stringKey="bahaiLandingHeroSubtitle"
                  size={'mediumNormal'}
                  color="white"
                  shadow
                  style={{ opacity: 0.9, maxWidth: 500 }}
                />
              </View>
            </View>
          </ScrollAnimatedView>

          {/* Feature Sections with Images */}
          <View style={{ gap: 32 }}>
            {/* Scripture Research */}
            <ScrollAnimatedView
              animation="slideUp"
              delay={0}
              style={{
                flexDirection: global.isDesktop ? 'row' : 'column',
                gap: global.isDesktop ? 32 : 20,
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: global.isDesktop ? 280 : '100%',
                  height: global.isDesktop ? 200 : 180,
                  borderRadius: style.borderRadiusLarge,
                  overflow: 'hidden',
                }}
              >
                <Image
                  image={bahaiResearchImage}
                  resizeMode="cover"
                  displaySize={280}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
              <View style={{ flex: 1, gap: 12 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <IconNormal
                    icon={searchIcon}
                    style={{ width: 28, height: 28 }}
                    color={'var(--app-primary)'}
                  />
                  <TextNormal
                    stringKey="bahaiLandingResearchTitle"
                    size={'largeBold'}
                  />
                </View>
                <TextNormal
                  stringKey="bahaiLandingResearchDesc"
                  size={'mediumNormal'}
                  style={{ opacity: 0.85 }}
                />
              </View>
            </ScrollAnimatedView>

            {/* AI Study Assistant */}
            <ScrollAnimatedView
              animation="slideUp"
              delay={100}
              style={{
                flexDirection: global.isDesktop ? 'row-reverse' : 'column',
                gap: global.isDesktop ? 32 : 20,
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: global.isDesktop ? 280 : '100%',
                  height: global.isDesktop ? 200 : 180,
                  borderRadius: style.borderRadiusLarge,
                  overflow: 'hidden',
                }}
              >
                <Image
                  image={bahaiAssistantImage}
                  resizeMode="cover"
                  displaySize={280}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
              <View style={{ flex: 1, gap: 12 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <IconNormal
                    icon={sparklesIcon}
                    style={{ width: 28, height: 28 }}
                    color={'var(--app-primary)'}
                  />
                  <TextNormal
                    stringKey="bahaiLandingAssistantTitle"
                    size={'largeBold'}
                  />
                </View>
                <TextNormal
                  stringKey="bahaiLandingAssistantDesc"
                  size={'mediumNormal'}
                  style={{ opacity: 0.85 }}
                />
              </View>
            </ScrollAnimatedView>

            {/* Fast Companion */}
            <ScrollAnimatedView
              animation="slideUp"
              delay={200}
              style={{
                flexDirection: global.isDesktop ? 'row' : 'column',
                gap: global.isDesktop ? 32 : 20,
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: global.isDesktop ? 280 : '100%',
                  height: global.isDesktop ? 200 : 180,
                  borderRadius: style.borderRadiusLarge,
                  overflow: 'hidden',
                }}
              >
                <Image
                  image={bahaiFastImage}
                  resizeMode="cover"
                  displaySize={280}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
              <View style={{ flex: 1, gap: 12 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <IconNormal
                    icon={calendarIcon}
                    style={{ width: 28, height: 28 }}
                    color={'var(--app-primary)'}
                  />
                  <TextNormal
                    stringKey="bahaiLandingFastTitle"
                    size={'largeBold'}
                  />
                </View>
                <TextNormal
                  stringKey="bahaiLandingFastDesc"
                  size={'mediumNormal'}
                  style={{ opacity: 0.85 }}
                />
              </View>
            </ScrollAnimatedView>
          </View>

          {/* Feature Cards Grid - Row 1 */}
          <ScrollAnimatedView animation="slideUp" delay={300}>
            <View
              style={{
                flexDirection: global.isDesktop ? 'row' : 'column',
                gap: 16,
              }}
            >
              <FeatureCard
                icon={bookmarkIcon}
                titleKey="bahaiLandingFeature1Title"
                descriptionKey="bahaiLandingFeature1Desc"
              />
              <FeatureCard
                icon={bookIcon}
                titleKey="bahaiLandingFeature2Title"
                descriptionKey="bahaiLandingFeature2Desc"
              />
            </View>
          </ScrollAnimatedView>

          {/* Feature Cards Grid - Row 2 */}
          <ScrollAnimatedView animation="slideUp" delay={400}>
            <View
              style={{
                flexDirection: global.isDesktop ? 'row' : 'column',
                gap: 16,
              }}
            >
              <FeatureCard
                icon={speakerWave3Icon}
                titleKey="bahaiLandingFeature3Title"
                descriptionKey="bahaiLandingFeature3Desc"
              />
              <FeatureCard
                icon={globeIcon}
                titleKey="bahaiLandingFeature4Title"
                descriptionKey="bahaiLandingFeature4Desc"
              />
            </View>
          </ScrollAnimatedView>

          {/* Why Andalib Section */}
          <ScrollAnimatedView
            animation="slideUp"
            delay={500}
            style={{
              paddingTop: global.isDesktop ? 32 : 24,
              paddingRight: global.isDesktop ? 32 : 24,
              paddingBottom: global.isDesktop ? 32 : 24,
              paddingLeft: global.isDesktop ? 32 : 24,
              backgroundColor: 'var(--app-tertiary)',
              borderRadius: style.borderRadiusLarge,
              gap: 16,
            }}
          >
            <TextNormal
              stringKey="bahaiLandingWhyTitle"
              size={'extraLargeBold'}
            />
            <TextNormal
              stringKey="bahaiLandingWhyDesc"
              size={'mediumNormal'}
              style={{ opacity: 0.9, lineHeight: 1.6 }}
            />
          </ScrollAnimatedView>

          {/* Sample Passages Pager */}
          <ScrollAnimatedView animation="slideUp" delay={600}>
            <View style={{ gap: 16 }}>
              <TextNormal
                stringKey="bahaiLandingResearchTitle"
                size={'largeBold'}
                style={{ textAlign: 'center' }}
              />
              <View
                style={{
                  height: global.isDesktop ? 240 : 200,
                  borderRadius: style.borderRadiusLarge,
                  overflow: 'hidden',
                }}
              >
                <Pager
                  delay={5000}
                  items={samplePassages.map((passage, index) => (
                    <View
                      key={index}
                      style={{
                        flex: 1,
                        position: 'relative',
                      }}
                    >
                      <Image
                        image={bahaiHeroImage}
                        resizeMode="cover"
                        displaySize="pageWidth"
                        style={{
                          width: '100%',
                          height: '100%',
                          position: 'absolute',
                        }}
                      />
                      <View
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          background:
                            'linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7))',
                        }}
                      />
                      <View
                        style={{
                          flex: 1,
                          paddingTop: global.isDesktop ? 32 : 24,
                          paddingRight: global.isDesktop ? 32 : 24,
                          paddingBottom: global.isDesktop ? 32 : 24,
                          paddingLeft: global.isDesktop ? 32 : 24,
                          justifyContent: 'flex-end',
                          gap: 8,
                          position: 'relative',
                        }}
                      >
                        <TextNormal
                          text={`"${passage.text}"`}
                          size={'mediumBold'}
                          color="white"
                          shadow
                          disableLocalization
                          style={{ fontStyle: 'italic' }}
                        />
                        <TextNormal
                          text={`— ${passage.author}`}
                          size={'mediumNormal'}
                          color="white"
                          shadow
                          style={{ opacity: 0.9 }}
                          disableLocalization
                        />
                      </View>
                    </View>
                  ))}
                />
              </View>
            </View>
          </ScrollAnimatedView>

          {/* CTA Section */}
          <ScrollAnimatedView
            animation="scale"
            style={{
              paddingTop: 24,
              paddingRight: 24,
              paddingBottom: 24,
              paddingLeft: 24,
              backgroundColor: 'var(--app-secondary)',
              borderRadius: style.borderRadiusLarge,
              gap: 16,
              alignItems: 'center',
            }}
          >
            <TextNormal
              stringKey="bahaiLandingCta"
              size={'largeBold'}
              style={{ textAlign: 'center' }}
            />
            <TextNormal
              stringKey="bahaiLandingCtaSubtitle"
              size={'mediumNormal'}
              style={{ textAlign: 'center', opacity: 0.9, maxWidth: 500 }}
            />
          </ScrollAnimatedView>
        </View>
      </ScrollViewWithPageData>
    </MainPage>
  );
}

function BahaiLandingFooter() {
  const global = useGlobal();

  const handleLogin = useCallback(() => {
    void showLoginPopup({ global, hideBranding: true });
  }, [global.show, global.isDesktop]);

  return (
    <>
      <BlurViewBackground />
      <View
        style={{
          gap: 12,
          paddingTop: 12,
          paddingBottom: 12,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <BigButton stringKey="signIn" onPress={handleLogin} />
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: 12,
          left: 12,
        }}
      >
        <BahaiLandingLanguagePicker />
      </View>
    </>
  );
}

function BahaiLandingLanguagePicker() {
  const global = useGlobal();

  const onPress = useCallback(
    (location: MenuRect) => {
      showMenu({
        global,
        router: global,
        location,
        align: 'left',
        children: (
          <View style={{ minWidth: 200 }}>
            {userLangs.map((lang: UserLang) => (
              <PressableOpacity
                key={lang}
                onPress={() => {
                  global.setLang(lang);
                }}
                style={{
                  backgroundColor:
                    global.lang === lang ? 'var(--app-primary)' : undefined,
                  paddingTop: 12,
                  paddingRight: 12,
                  paddingBottom: 12,
                  paddingLeft: 12,
                }}
              >
                <TextNormal
                  text={`${userLangFlags[lang]} ${userLangLongNames[lang]}`}
                  size={'mediumBold'}
                  disableLocalization
                />
              </PressableOpacity>
            ))}
          </View>
        ),
      });
    },
    [global.show, global.isDesktop, global.setLang, global.lang],
  );

  return (
    <PressableOpacity onPress={onPress}>
      <TextNormal
        text={userLangFlags[global.lang]}
        size={'extraLargeBold'}
        disableLocalization
      />
    </PressableOpacity>
  );
}

function FeatureCard({
  icon,
  titleKey,
  descriptionKey,
}: {
  icon: import('shared/AppIcons').AppIcon;
  titleKey: StringKey;
  descriptionKey: StringKey;
}) {
  return (
    <View
      style={{
        flex: 1,
        paddingTop: 20,
        paddingRight: 20,
        paddingBottom: 20,
        paddingLeft: 20,
        backgroundColor: 'var(--app-tertiary)',
        borderRadius: style.borderRadiusLarge,
        gap: 12,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: 'var(--app-primary)',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <IconNormal
          icon={icon}
          style={{ width: 24, height: 24 }}
          color={'white'}
        />
      </View>
      <TextNormal stringKey={titleKey} size={'largeBold'} />
      <TextNormal
        stringKey={descriptionKey}
        size={'mediumNormal'}
        style={{ opacity: 0.85 }}
      />
    </View>
  );
}
