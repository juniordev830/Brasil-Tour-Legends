import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cleanAtlasProgress} from './src/atlas-progress.mjs';

test('atlas progress keeps only positive times and integer ranks from known stage and bike ids', () => {
  const stages = [['rn-01'], ['rn-02'], ['rn-03'], ['rn-04']];
  const records = {'rn-01:mtb': 0, 'rn-02:road': 100, 'rn-03:mtb': Infinity, 'rn-04:road': -2, 'unknown:mtb': 10, 'rn-01:other': 10};
  const career = {'rn-01':{position:0,time:100}, 'rn-02':{position:3,time:100,title:'invalid title'}, 'rn-03':{position:1.2,time:100}, 'rn-04':{position:6,time:-1}, 'unknown':{position:1,time:1}};
  assert.deepEqual(cleanAtlasProgress(records, career, stages, ['mtb','road']), {
    records:{'rn-02:road':100}, career:{'rn-02':{position:3,time:100}}
  });
  assert.equal(records['rn-01:mtb'], 0);
  assert.equal(career['rn-02'].title, 'invalid title');
});

test('valid ranks at both boundaries survive, incorrect types do not', () => {
  const stages = [['rn-01'],['rn-02'],['rn-03'],['rn-04']];
  const career = {'rn-01':{position:1,time:2},'rn-02':{position:6,time:3},'rn-03':{position:'2',time:9},'rn-04':{position:7,time:8}};
  const {records, career: cleaned} = cleanAtlasProgress({'rn-01:mtb':'20','rn-02:mtb':48}, career, stages,['mtb']);
  assert.deepEqual(records, {'rn-02:mtb':48});
  assert.deepEqual(cleaned, {'rn-01':{position:1,time:2},'rn-02':{position:6,time:3}});
});
