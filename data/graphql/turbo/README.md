# Development graphql schema for Turbonomic


Very quick and basic graphql API for Markets Actions

```
stepzen request 'query {marketActions {actionID } }'
stepzen request 'query q($m: String!) {marketActions(market_uuid: $m)  {actionID } }' --var m=Market
```


### Notes

#### detail_level
The type structure was built using no `detail_level` and no difference between `STANDARD` and `EXECUTION` is apparent.  However, it's quite possible we're dropping some elements.   Fix by using OpenAPI to build the GraphQL type structure [LATER].

#### POST

Partial impl. in place as `marketActionsFiltered`.  When importing from OpenAPI, this should build out all the arguments properly, but it may be better to curate it and limit the number of inputs.

There is a POST version of /markets/{market_Uuid}/actions ( /apidoc/#/Markets/getActionsByMarketUuid ) that allows finer grained filtering of the actions.  Likely useful as you can do stuff like:
```
  "relatedEntityTypes": "Selecting a VCD, and specifying '\"related_entities\": [\"VirtualMachine\"] will include the actions for any VM in the given VDC",
  "targetEntityTypes": "Specifying '\"target_entities\": [\"VirtualMachine\"] will include the actions where the target entity is a VM.",
```

The filters are specified in the POST body.   Likely will need to be a JSON, but it would be nice if we could specify as a GraphQL type...

In addition, this will require finessing the URL query parameters (always set a value so they get specified).
