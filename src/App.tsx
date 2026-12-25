import { isPhoneLayout } from './wall/uiScale';
import { useEffect, useMemo, type ReactNode } from 'react';
import { CalendarProvider } from './calendar/CalendarContext';
import { LeaveProvider } from './now/LeaveContext';
import { WeatherProvider } from './weather/WeatherContext';
import { emailKey } from './calendar/useCalendar';
import { useAuth } from './auth/useAuth';
import { parentOf, useFamily } from './auth/useFamily';
import { FamilyPanel } from './components/FamilyPanel';
import { firebaseConfig } from './data/config';
import { inviteParent } from './data/family';
import { startFirebase, type FirebaseHandles } from './data/firebase';
import { createFirestoreStore } from './data/firestoreStore';
import { FamilyInfoContext, LOCAL_FAMILY, type FamilyInfo } from './data/FamilyInfo';
import { createLocalStore } from './data/localStore';
import { StoreContext } from './data/StoreContext';
import type { FamilyStore } from './data/store';
import { FamilySetupScreen } from './screens/FamilySetupScreen';
import { WallScreen } from './screens/WallScreen';
import { SignInScreen } from './screens/SignInScreen';

/** Phones get the Day list; the wall gets the side-by-side layout (Parent → Wall → Layout can choose). */
const isPhone = () => isPhoneLayout();

export function App() {
  const config = firebaseConfig();
  return config ? <CloudApp handles={startFirebase(config)} /> : <LocalApp />;
}

/** No Firebase config: everything stays on this device (Phase 1 behaviour, and the demo page). */
function LocalApp() {
  const store = useMemo(() => createLocalStore(), []);
  return <Routine store={store} />;
}

function Routine({ store, parentTools, family = LOCAL_FAMILY }: { store: FamilyStore; parentTools?: ReactNode; family?: FamilyInfo }) {
  return (
    <StoreContext.Provider value={store}>
      <FamilyInfoContext.Provider value={family}>
        <CalendarProvider>
          <LeaveProvider>
            <WeatherProvider>
              <WallScreen isPhone={isPhone()} parentTools={parentTools} />
            </WeatherProvider>
          </LeaveProvider>
        </CalendarProvider>
      </FamilyInfoContext.Provider>
    </StoreContext.Provider>
  );
}

function Splash({ text }: { text: string }) {
  return <main className="screen gate"><p className="gate-text">{text}</p></main>;
}

function CloudApp({ handles }: { handles: FirebaseHandles }) {
  const auth = useAuth(handles.auth);
  if (auth.state.status === 'loading') return <Splash text="Loading…" />;
  if (auth.state.status === 'signedOut') return <SignInScreen onSignIn={auth.signIn} error={auth.error} />;
  return <FamilyGate key={auth.state.user.uid} handles={handles} user={auth.state.user} onSignOut={auth.signOut} />;
}

function FamilyGate({ handles, user, onSignOut }: {
  handles: FirebaseHandles;
  user: Parameters<typeof parentOf>[0];
  onSignOut: () => void;
}) {
  const { state, create, join, retry } = useFamily(handles.db, user);
  const familyId = state.status === 'ready' ? state.family.id : undefined;
  const store = useMemo(() => (familyId ? createFirestoreStore(handles.db, familyId) : undefined), [handles.db, familyId]);

  // Record this parent's email and first name, so shared-calendar events can say who added them.
  useEffect(() => {
    if (!store || !user.email) return;
    const p = parentOf(user);
    void store.putDoc(['settings', 'parents'], { emails: { [emailKey(p.email)]: p.name } }, true);
  }, [store, user]);

  if (state.status === 'loading') return <Splash text="Finding your family…" />;
  if (state.status === 'error') {
    return (
      <main className="screen gate">
        <p className="notice" role="alert">{state.message}</p>
        <button type="button" className="btn btn--primary" onClick={retry}>Try again</button>
        <button type="button" className="btn" onClick={onSignOut}>Sign out</button>
      </main>
    );
  }
  if (state.status === 'none' || !store) {
    return (
      <FamilySetupScreen email={user.email ?? ''} invite={state.status === 'none' ? state.invite : undefined}
        onCreate={create} onJoin={join} onSignOut={onSignOut} />
    );
  }
  const family = state.family;
  const info: FamilyInfo = {
    parents: family.members.map((uid) => ({ id: uid, name: family.parentNames[uid] ?? 'Parent' })),
    me: { id: user.uid, name: family.parentNames[user.uid] ?? parentOf(user).name },
  };
  return (
    <Routine
      store={store}
      family={info}
      parentTools={
        <FamilyPanel family={state.family} signedInAs={user.email ?? ''}
          onInvite={(email) => inviteParent(handles.db, state.family.id, email)} onSignOut={onSignOut} />
      }
    />
  );
}
