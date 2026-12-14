Zwift 4000 tracker

Home Assitant action YAML
```
alias: Zwift Drop Record
description: Record Zwift session data to R4000 tracker
triggers:
  - trigger: state
    entity_id:
      - sensor.basement_zwift_world
    from:
      - unknown
conditions: []
actions:
  - variables:
      start_date: '{{ now().strftime(''%Y-%m-%d'') }}'
      start_time: '{{ now().strftime(''%I:%M %p'') }}'
      start_drops: '{{ states(''sensor.basement_zwift_world'')}}'
  - wait_for_trigger:
      - trigger: state
        entity_id: sensor.basement_zwift_world
        to: unknown
  - variables:
      end_time: '{{ now().strftime(''%I:%M %p'') }}'
      end_drops: '{{ states(''sensor.basement_zwift_world'')}}'
  - action: rest_command.github_get_zwift_log
    response_variable: github_file
  - if:
      - condition: template
        value_template: '{{ github_file.status == 200}}'
    then:
      - variables:
          new_row: >-
            {{ start_date
            }},{{start_time}},{{start_drops}},{{end_time}},{{end_drops}}, {{
            (end_drops | int(0)) - (start_drops | int(o))}}{{ '\n'}}
          new_content: '{{ (github_file.content.content | base64_decode) ~ new_row}}'
      - action: rest_command.github_put_zwift_log
        data:
          message: Record Zwift session {{ start_date }}
          content: '{{ new_content }}'
          sha: '{{ github_file.content.sha }}'
        response_variable: github_put_response
    else:
      - action: notify.persistent_notification
        data:
          message: >-
            Failed to retrieve Zwift log from GitHub. HTTP status: {{
            github_file.status }}
mode: single
```
