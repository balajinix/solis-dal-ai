import {
  SideNav, SideNavItems, SideNavLink,
} from "@carbon/react";
import {
  Code,
  ResultDraft,
  TestTool,
  Home,
  IbmWatsonxAssistant,
} from "@carbon/icons-react";

function Navigation() {
   return (<>
    <SideNav aria-label="Side navigation" isRail>
      <SideNavItems>
        <SideNavLink
          renderIcon={Home}
          href="/homepage">
            Home
        </SideNavLink>
        <SideNavLink
          renderIcon={ResultDraft}
          href="/instana">
            Instana
        </SideNavLink>
        <SideNavLink
          renderIcon={Code}
          href="/concert">
            Concert
        </SideNavLink>
        <SideNavLink
          renderIcon={TestTool}
          href="/turbo">
            Turbonomics
        </SideNavLink>
        <SideNavLink
          renderIcon={IbmWatsonxAssistant}
          href="/solis-dal-ai">
            Solis DAL.AI
        </SideNavLink>
      </SideNavItems>
    </SideNav>;
  </>
  );
  
}

export default Navigation;  
